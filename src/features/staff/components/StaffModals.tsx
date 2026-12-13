import { useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { Staff, LeaveRequest, LeaveType } from '../../../types';

export function EditStaffModal({ staff, onClose, onSave }: { staff: Staff; onClose: () => void; onSave: (updates: Partial<Staff>) => void }) {
  const [form, setForm] = useState(staff);
  const set = (updates: Partial<Staff>) => setForm((prev) => ({ ...prev, ...updates }));

  return (
    <Modal isOpen onClose={onClose} title="Edit Staff Record" size="lg">
      <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
        <div className="grid grid-2 gap-4">
          <Input label="First Name" required value={form.firstName} onChange={(e) => set({ firstName: e.target.value })} />
          <Input label="Last Name" required value={form.lastName} onChange={(e) => set({ lastName: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => set({ email: e.target.value })} />
          <Input label="Phone" required value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          <Input label="Qualification" value={form.qualification} onChange={(e) => set({ qualification: e.target.value })} />
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save Changes</Button>
        </div>
      </form>
    </Modal>
  );
}

type NewLeave = Pick<LeaveRequest, 'type' | 'startDate' | 'endDate' | 'reason'>;

export function LeaveModal({ onClose, onSave }: { onClose: () => void; onSave: (leave: NewLeave) => void }) {
  const [form, setForm] = useState<NewLeave>({ type: 'annual', startDate: '', endDate: '', reason: '' });
  const set = (updates: Partial<NewLeave>) => setForm((prev) => ({ ...prev, ...updates }));

  return (
    <Modal isOpen onClose={onClose} title="Apply for Leave">
      <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
        <Select label="Leave Type" value={form.type} onChange={(e) => set({ type: e.target.value as LeaveType })}
          options={['annual', 'sick', 'maternity', 'paternity', 'unpaid', 'other'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
        <Input label="Start Date" type="date" required value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
        <Input label="End Date" type="date" required min={form.startDate} value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />
        <Input label="Reason" required value={form.reason} onChange={(e) => set({ reason: e.target.value })} />
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Submit Request</Button>
        </div>
      </form>
    </Modal>
  );
}
