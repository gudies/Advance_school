import { classOptions } from '../../../services/settings';
import { useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { Student, ClassLevel, Gender } from '../../../types';

interface Props {
  student: Student;
  onClose: () => void;
  onSave: (updates: Partial<Student>) => void;
}

export function EditStudentModal({ student, onClose, onSave }: Props) {
  const [form, setForm] = useState(student);
  const set = (updates: Partial<Student>) => setForm((prev) => ({ ...prev, ...updates }));
  const setGuardian = (updates: Partial<Student['guardian']>) => set({ guardian: { ...form.guardian, ...updates } });

  return (
    <Modal isOpen onClose={onClose} title="Edit Student Record" size="lg">
      <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
        <div className="grid grid-2 gap-4">
          <Input label="First Name" required value={form.firstName} onChange={(e) => set({ firstName: e.target.value })} />
          <Input label="Last Name" required value={form.lastName} onChange={(e) => set({ lastName: e.target.value })} />
          <Input label="Date of Birth" type="date" value={form.dateOfBirth.slice(0, 10)} onChange={(e) => set({ dateOfBirth: e.target.value })} />
          <Select label="Gender" value={form.gender} onChange={(e) => set({ gender: e.target.value as Gender })} options={['Female', 'Male'].map((v) => ({ value: v, label: v }))} />
          <Select label="Class" value={form.classLevel} onChange={(e) => set({ classLevel: e.target.value as ClassLevel })} options={classOptions(form.classLevel)} />
          <Input label="Home Address" value={form.address} onChange={(e) => set({ address: e.target.value })} />
          <Input label="Guardian Name" value={form.guardian.name} onChange={(e) => setGuardian({ name: e.target.value })} />
          <Input label="Guardian Phone" value={form.guardian.phone} onChange={(e) => setGuardian({ phone: e.target.value })} />
          <Input label="Guardian Email" type="email" value={form.guardian.email ?? ''} onChange={(e) => setGuardian({ email: e.target.value.trim().toLowerCase() })} />
          <Input label="Medical Info" value={form.healthInfo ?? ''} onChange={(e) => set({ healthInfo: e.target.value })} />
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save Changes</Button>
        </div>
      </form>
    </Modal>
  );
}
