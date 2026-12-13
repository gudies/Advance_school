import { LocalStorageAdapter } from './adapters/localStorageAdapter';
import { Student } from '../types/student';
import { FeeEntry } from '../types/finance';

/** What each pupil still owes, by student id. Only pupils who owe are listed. */
export function feeDebts(): Map<string, number> {
  const pesewas = new Map<string, number>();
  for (const f of new LocalStorageAdapter<FeeEntry>('advance_fees').getAll()) {
    const value = Math.round(f.amount * 100) * (f.kind === 'charge' ? 1 : -1);
    pesewas.set(f.studentId, (pesewas.get(f.studentId) ?? 0) + value);
  }
  return new Map([...pesewas].filter(([, value]) => value > 0).map(([id, value]) => [id, value / 100]));
}

export function owingStudents() {
  const debts = feeDebts();
  return new LocalStorageAdapter<Student>('advance_students')
    .getAll()
    .filter((s) => debts.has(s.id))
    .map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}`, classLevel: s.classLevel, owed: debts.get(s.id)! }))
    .sort((a, b) => b.owed - a.owed);
}
