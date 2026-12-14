import { pushChanges } from './adapters/firebaseSync';
import { useAuthStore } from '../stores/authStore';
import { money } from '../types/finance';
import { newId } from '../utils/ids';

type Row = Record<string, unknown> & { id: string };
interface Change { from?: Row; to?: Row }

const LOG = 'advance_activity_logs';

/** What is recorded. Accounts and settings write their own entries; message contents stay private. */
const TRACKED: Record<string, [code: string, noun: string]> = {
  advance_students: ['STUDENT', 'student'],
  advance_staff: ['STAFF', 'staff member'],
  advance_student_attendance: ['STUDENT_ATTENDANCE', 'student attendance record'],
  advance_staff_attendance: ['STAFF_ATTENDANCE', 'staff attendance record'],
  advance_assessments: ['ASSESSMENT', 'assessment'],
  advance_exam_results: ['MARK', 'mark'],
  advance_fees: ['FEE_RECORD', 'fee record'],
  advance_staff_payments: ['STAFF_PAYMENT', 'staff payment'],
  advance_announcements: ['ANNOUNCEMENT', 'announcement'],
  advance_events: ['EVENT', 'event'],
  advance_departments: ['DEPARTMENT', 'department'],
  advance_assignments: ['ASSIGNMENT', 'assignment'],
  advance_leave_requests: ['LEAVE_REQUEST', 'leave request'],
};

const read = (key: string): Row[] => JSON.parse(localStorage.getItem(key) || '[]');

export function note(action: string, details: string) {
  const user = useAuthStore.getState().user;
  // The database does not let parents write to the log, and they cannot change records
  if (!user || user.role === 'parent') return;
  const before = read(LOG);
  const after = [...before, {
    id: newId('log'),
    userId: user.id,
    userName: `${user.firstName} ${user.lastName}`,
    action,
    details,
    timestamp: new Date().toISOString(),
  }];
  localStorage.setItem(LOG, JSON.stringify(after));
  pushChanges(LOG, before, after);
}

function nameOf(row: Row): string {
  if (row.firstName) return `${row.firstName} ${row.lastName}`;
  if (row.title || row.name) return String(row.title ?? row.name);
  const list = row.studentId ? 'advance_students' : row.staffId ? 'advance_staff' : '';
  const person = list && read(list).find((p) => p.id === (row.studentId ?? row.staffId));
  return person ? `for ${person.firstName} ${person.lastName}` : '';
}

function describe(key: string, verb: string, changes: Change[]) {
  const [code, noun] = TRACKED[key];
  const past = { ADD: 'Added', EDIT: 'Edited', DELETE: 'Deleted' }[verb]!;
  if (changes.length > 1) return note(`${verb}_${code}`, `${past} ${changes.length} ${noun}s`);

  const { from, to } = changes[0];
  const row = (to ?? from)!;
  const amount = typeof row.amount === 'number' ? `: ${money(row.amount)}` : '';
  const status = from && to && from.status !== to.status ? ` (${from.status} to ${to.status})` : '';
  const decision = code === 'LEAVE_REQUEST' && status && (to!.status === 'approved' ? 'APPROVE_LEAVE' : to!.status === 'rejected' ? 'REJECT_LEAVE' : '');
  note(decision || `${verb}_${code}`, `${past} ${noun} ${nameOf(row)}`.trim() + amount + status);
}

let pending = new Map<string, Map<string, Change>>();

/**
 * Called for every saved change. Changes made in one go are summed up together, so saving a
 * register is one entry, and a record removed and put straight back is not reported as deleted.
 */
export function record(key: string, before: Row[], after: Row[]) {
  if (!TRACKED[key]) return;
  if (pending.size === 0) queueMicrotask(flush);
  const changes = pending.get(key) ?? new Map<string, Change>();
  pending.set(key, changes);
  const old = new Map(before.map((row) => [row.id, row]));
  const now = new Map(after.map((row) => [row.id, row]));
  new Set([...old.keys(), ...now.keys()]).forEach((id) => {
    if (JSON.stringify(old.get(id)) === JSON.stringify(now.get(id))) return;
    changes.set(id, { from: changes.has(id) ? changes.get(id)!.from : old.get(id), to: now.get(id) });
  });
}

/** Saving a register removes each day's record and writes it anew: treat the pair as one record. */
function rejoin(changes: Map<string, Change>) {
  const slot = (row: Row) => row.date && (row.studentId || row.staffId) && `${row.studentId ?? row.staffId}|${String(row.date).slice(0, 10)}`;
  const removed = new Map<unknown, [string, Row]>();
  changes.forEach(({ from, to }, id) => { if (from && !to && slot(from)) removed.set(slot(from), [id, from]); });
  changes.forEach(({ from, to }, id) => {
    const old = !from && to && slot(to) ? removed.get(slot(to)) : undefined;
    if (!old) return;
    changes.delete(old[0]);
    changes.set(id, { from: { ...old[1], id }, to });
  });
}

const same = (a?: Row, b?: Row) =>
  !!a && !!b && JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

function flush() {
  const batch = pending;
  pending = new Map();
  batch.forEach((changes, key) => {
    const groups: Record<string, Change[]> = { ADD: [], EDIT: [], DELETE: [] };
    rejoin(changes);
    changes.forEach((c) => {
      if (same(c.from, c.to)) return;
      groups[!c.from ? 'ADD' : !c.to ? 'DELETE' : 'EDIT'].push(c);
    });
    Object.entries(groups).forEach(([verb, list]) => list.length && describe(key, verb, list));
  });
}
