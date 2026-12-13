import { dbRequest, isCloud } from '../cloud';
import { useNotificationStore } from '../../stores/notificationStore';

export const COLLECTIONS = [
  'advance_users',
  'advance_students',
  'advance_staff',
  'advance_staff_attendance',
  'advance_assessments',
  'advance_exam_results',
  'advance_student_attendance',
  'advance_announcements',
  'advance_messages',
  'advance_conversations',
  'advance_events',
  'advance_leave_requests',
  'advance_settings',
  'advance_activity_logs',
  'advance_departments',
  'advance_assignments',
  'advance_submissions',
];

type Row = { id: string; timestamp?: string; createdAt?: string; permissions?: unknown[] };

// User accounts live under /profiles, which the database rules use to decide access.
const remotePath = (key: string) => (key === 'advance_users' ? 'profiles' : key);

let queue: Promise<unknown> = Promise.resolve();

/** Sends only the records that changed, so one device cannot overwrite another's whole list. */
export function pushChanges(key: string, before: Row[], after: Row[]): void {
  if (!isCloud) return;
  const old = new Map(before.map((item) => [item.id, JSON.stringify(item)]));
  const changes: Record<string, Row | null> = {};
  after.forEach((item) => {
    if (old.get(item.id) !== JSON.stringify(item)) changes[item.id] = item;
    old.delete(item.id);
  });
  old.forEach((_, id) => { changes[id] = null; });

  Object.entries(changes).forEach(([id, value]) => {
    queue = queue
      .then(() => dbRequest(`${remotePath(key)}/${id}`, value ? 'PUT' : 'DELETE', value ?? undefined))
      .catch((error) => {
        console.error(`Could not save ${key}/${id}:`, error);
        useNotificationStore.getState().addToast({
          type: 'error',
          title: 'Not saved',
          message: 'A change did not reach the school database. Check your connection and permissions, then reload and try again.',
          duration: 0,
        });
      });
  });
}

/** Replaces the local copy with the database. Throws if anything cannot be read. */
export async function pullAll(): Promise<void> {
  await queue;
  const results = await Promise.all(COLLECTIONS.map((key) => dbRequest(remotePath(key))));
  COLLECTIONS.forEach((key, i) => {
    const rows = Object.entries<Row>(results[i] ?? {}).map(([id, row]) => ({ ...row, id }));
    rows.sort((a, b) => String(a.timestamp ?? a.createdAt ?? '').localeCompare(String(b.timestamp ?? b.createdAt ?? '')));
    // The database drops empty lists, so restore them.
    if (key === 'advance_users') rows.forEach((row) => { row.permissions ??= []; });
    localStorage.setItem(key, JSON.stringify(rows));
  });
}

export const clearLocalRecords = () => COLLECTIONS.forEach((key) => localStorage.removeItem(key));
