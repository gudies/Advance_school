import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageWrapper } from '../../../components/layout/PageWrapper';
import { DataTable, Column } from '../../../components/data-display/DataTable';
import { Card, CardBody, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Modal } from '../../../components/ui/Modal';
import { Tabs } from '../../../components/ui/Tabs';
import { LocalStorageAdapter } from '../../../services/adapters/localStorageAdapter';
import { getSettings, classOptions } from '../../../services/settings';
import { useAuthStore } from '../../../stores/authStore';
import { useNotificationStore } from '../../../stores/notificationStore';
import { useConfirmationStore } from '../../../stores/confirmationStore';
import { Student, isCurrent } from '../../../types/student';
import { Staff } from '../../../types/staff';
import { FeeEntry, StaffPayment, PAYMENT_METHODS, money } from '../../../types/finance';

const students = new LocalStorageAdapter<Student>('advance_students');
const staff = new LocalStorageAdapter<Staff>('advance_staff');
const fees = new LocalStorageAdapter<FeeEntry>('advance_fees');
const pay = new LocalStorageAdapter<StaffPayment>('advance_staff_payments');

type Form = 'bill' | 'fee' | 'staff' | null;
const today = () => new Date().toISOString().slice(0, 10);
const nameOf = (p?: { firstName: string; lastName: string }) => (p ? `${p.firstName} ${p.lastName}` : 'Removed record');
const total = (rows: { amount: number }[]) => rows.reduce((sum, row) => sum + Math.round(row.amount * 100), 0) / 100;

interface Account { id: string; name: string; classLevel: string; billed: number; paid: number; balance: number }

export default function FinancePage() {
  const { user } = useAuthStore();
  const addToast = useNotificationStore((s) => s.addToast);
  const askConfirm = useConfirmationStore((s) => s.askConfirm);
  const [params] = useSearchParams();

  const [tab, setTab] = useState(params.get('staff') ? 'staff' : 'fees');
  const [selected, setSelected] = useState(params.get('student') ?? '');
  const [classFilter, setClassFilter] = useState('all');
  const [owingOnly, setOwingOnly] = useState(params.get('owing') === '1');
  const [feeRows, setFeeRows] = useState(() => fees.getAll());
  const [payRows, setPayRows] = useState(() => pay.getAll());
  const [form, setForm] = useState<Form>(null);
  const [target, setTarget] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState(PAYMENT_METHODS[0]);
  const [reference, setReference] = useState('');

  const pupils = useMemo(() => students.getAll(), []);
  const workers = useMemo(() => staff.getAll(), []);

  const accounts: Account[] = pupils
    .filter((s) => isCurrent(s.status) || feeRows.some((f) => f.studentId === s.id))
    .filter((s) => classFilter === 'all' || s.classLevel === classFilter)
    .map((s) => {
      const mine = feeRows.filter((f) => f.studentId === s.id);
      const billed = total(mine.filter((f) => f.kind === 'charge'));
      const paid = total(mine.filter((f) => f.kind === 'payment'));
      return { id: s.id, name: nameOf(s), classLevel: s.classLevel, billed, paid, balance: Math.round((billed - paid) * 100) / 100 };
    });

  const staffFilter = params.get('staff');
  const staffRows = payRows
    .filter((p) => !staffFilter || p.staffId === staffFilter)
    .map((p) => ({ ...p, name: nameOf(workers.find((w) => w.id === p.staffId)) }));

  const open = (next: Form, preset = '') => {
    setForm(next);
    setTarget(preset);
    setDescription(next === 'bill' ? `School fees, ${getSettings().activeTerm}` : next === 'fee' ? 'Fee payment' : 'Salary');
    setAmount('');
    setDate(today());
    setReference('');
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Math.round(Number(amount) * 100) / 100;
    if (!target || !description.trim() || !(value > 0) || !date) {
      addToast({ type: 'error', message: 'Choose who it is for and enter a description, date and amount above zero.' });
      return;
    }
    const base = { description: description.trim(), amount: value, date, createdAt: new Date().toISOString(), recordedBy: nameOf(user ?? undefined) };

    if (form === 'staff') {
      pay.create({ ...base, staffId: target, method, reference });
      setPayRows(pay.getAll());
    } else {
      const { activeTerm: term, academicYear } = getSettings();
      // A bill can go to one pupil or a whole class
      const ids = target.startsWith('class:')
        ? pupils.filter((s) => `class:${s.classLevel}` === target && isCurrent(s.status)).map((s) => s.id)
        : [target];
      if (ids.length === 0) {
        addToast({ type: 'error', message: 'There are no pupils in that class.' });
        return;
      }
      const added: FeeEntry[] = ids.map((studentId) => ({
        ...base, id: crypto.randomUUID(), studentId, term, academicYear,
        kind: form === 'bill' ? 'charge' : 'payment',
        ...(form === 'fee' ? { method, reference } : {}),
      }));
      fees.replaceAll([...fees.getAll(), ...added]);
      setFeeRows(fees.getAll());
    }
    setForm(null);
    addToast({ type: 'success', message: 'Record saved.' });
  };

  const remove = (kind: 'fee' | 'staff', id: string) =>
    askConfirm({
      title: 'Delete this record?',
      message: 'Use this only to correct a mistake. It cannot be undone.',
      confirmLabel: 'Delete',
      type: 'danger',
      onConfirm: () => {
        if (kind === 'fee') { fees.delete(id); setFeeRows(fees.getAll()); }
        else { pay.delete(id); setPayRows(pay.getAll()); }
      },
    });

  const deleteButton = (kind: 'fee' | 'staff', id: string) => (
    <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => remove(kind, id)}>Delete</Button>
  );

  const accountColumns: Column<Account>[] = [
    { header: 'Student', accessorKey: 'name' },
    { header: 'Class', accessorKey: 'classLevel' },
    { header: 'Billed', accessorKey: 'billed', cell: (a) => money(a.billed) },
    { header: 'Paid', accessorKey: 'paid', cell: (a) => money(a.paid) },
    { header: 'Balance', accessorKey: 'balance', cell: (a) => <span className={a.balance > 0 ? 'text-rose-600 font-bold' : ''}>{money(a.balance)}</span> },
    { header: 'Actions', accessorKey: 'id', cell: (a) => <Button variant="outline" size="sm" onClick={() => setSelected(a.id)}>Statement</Button> },
  ];

  const entryColumns: Column<FeeEntry>[] = [
    { header: 'Date', accessorKey: 'date' },
    { header: 'Description', accessorKey: 'description' },
    { header: 'Term', accessorKey: 'term' },
    { header: 'Charge', accessorKey: 'charge', sortValue: (f) => (f.kind === 'charge' ? f.amount : 0), cell: (f) => (f.kind === 'charge' ? money(f.amount) : '') },
    { header: 'Payment', accessorKey: 'payment', sortValue: (f) => (f.kind === 'payment' ? f.amount : 0), cell: (f) => (f.kind === 'payment' ? money(f.amount) : '') },
    { header: 'Method / Ref', accessorKey: 'method', cell: (f) => [f.method, f.reference].filter(Boolean).join(' · ') },
    { header: 'Actions', accessorKey: 'id', cell: (f) => deleteButton('fee', f.id) },
  ];

  const payColumns: Column<StaffPayment & { name: string }>[] = [
    { header: 'Date', accessorKey: 'date' },
    { header: 'Staff Member', accessorKey: 'name' },
    { header: 'Description', accessorKey: 'description' },
    { header: 'Amount', accessorKey: 'amount', cell: (p) => money(p.amount) },
    { header: 'Method / Ref', accessorKey: 'method', cell: (p) => [p.method, p.reference].filter(Boolean).join(' · ') },
    { header: 'Actions', accessorKey: 'id', cell: (p) => deleteButton('staff', p.id) },
  ];

  const chosen = pupils.find((s) => s.id === selected);
  const statement = feeRows.filter((f) => f.studentId === selected).sort((a, b) => a.date.localeCompare(b.date));
  const account = accounts.find((a) => a.id === selected);

  const studentChoices = pupils.map((s) => ({ value: s.id, label: `${nameOf(s)} (${s.classLevel})` }));
  const choices =
    form === 'staff' ? workers.map((w) => ({ value: w.id, label: nameOf(w) }))
    : form === 'bill' ? [...classOptions().map((c) => ({ value: `class:${c.value}`, label: `Everyone in ${c.label}` })), ...studentChoices]
    : studentChoices;

  return (
    <PageWrapper title="Financial Records" subtitle="School fees and staff payments. This keeps records only; it does not collect or send money.">
      <div className="space-y-6">
        <Tabs tabs={[{ id: 'fees', label: 'School Fees' }, { id: 'staff', label: 'Staff Payments' }]} activeTab={tab} onChange={setTab} variant="pill" />

        {tab === 'fees' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[['Total billed', total(accounts.map((a) => ({ amount: a.billed })))], ['Total paid', total(accounts.map((a) => ({ amount: a.paid })))], ['Outstanding', total(accounts.map((a) => ({ amount: a.balance })))]].map(([label, value]) => (
                <Card key={label}><CardBody><p className="text-xs text-secondary uppercase">{label}</p><p className="text-xl font-bold">{money(value as number)}</p></CardBody></Card>
              ))}
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Select label="Class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)} options={[{ value: 'all', label: 'All classes' }, ...classOptions()]} />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => open('bill')}>Bill Fees</Button>
                <Button variant="primary" onClick={() => open('fee', selected)}>Record Fee Payment</Button>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={owingOnly} onChange={(e) => setOwingOnly(e.target.checked)} />
              Show only students owing fees
            </label>
            <DataTable key={String(owingOnly)} data={owingOnly ? accounts.filter((a) => a.balance > 0) : accounts} columns={accountColumns} printTitle={owingOnly ? 'Students owing fees' : 'School fee balances'} searchKey="name" searchPlaceholder="Search student..." />
            {chosen && (
              <Card>
                <CardHeader>
                  <CardTitle>Statement: {nameOf(chosen)} · Balance {money(account?.balance ?? total(statement.map((f) => ({ amount: f.kind === 'charge' ? f.amount : -f.amount }))))}</CardTitle>
                </CardHeader>
                <CardBody>
                  <DataTable key={selected} data={statement} columns={entryColumns} printTitle={`Fee statement: ${nameOf(chosen)} (${chosen.classLevel})`} />
                </CardBody>
              </Card>
            )}
          </>
        )}

        {tab === 'staff' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">Total recorded: {money(total(staffRows))}</p>
              <Button variant="primary" onClick={() => open('staff', staffFilter ?? '')}>Record Staff Payment</Button>
            </div>
            <DataTable data={staffRows} columns={payColumns} searchKey="name" searchPlaceholder="Search staff..." printTitle="Staff payments" />
          </>
        )}
      </div>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form === 'bill' ? 'Bill Fees' : form === 'fee' ? 'Record Fee Payment' : 'Record Staff Payment'}>
        <form onSubmit={save} className="space-y-4">
          <Select label="For" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Choose..." options={choices} />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Amount (GH₵)" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {form !== 'bill' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value)} options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} />
              <Input label="Receipt / reference" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={() => setForm(null)}>Cancel</Button>
            <Button variant="primary" type="submit">Save</Button>
          </div>
        </form>
      </Modal>
    </PageWrapper>
  );
}
