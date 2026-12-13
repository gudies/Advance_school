import { dbRequest, isCloud } from '../cloud';
import { renameClass } from '../../types/common';
import { User } from '../../types/auth';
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

type Row = { id: string; timestamp?: string; createdAt?: string; permissions?: unknown[]; classLevel?: string };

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

type Data = Record<string, Row> | null;

const toRows = (data: Data): Row[] =>
  Object.entries(data ?? {}).map(([id, row]) => ({ ...row, id }));

/** Staff read whole lists. */
async function readAsStaff(): Promise<Row[][]> {
  const results = await Promise.all(COLLECTIONS.map((key) => dbRequest(remotePath(key))));
  return results.map(toRows);
}

/** Parents may only ask for their own children and public notices; the database rules refuse anything wider. */
async function readAsParent(user: User): Promise<Row[][]> {
  const where = async (key: string, orderBy: string, equalTo: string) =>
    toRows(await dbRequest(key, 'GET', undefined, { orderBy, equalTo }));

  const children = await where('advance_students', 'guardian/email', user.email.toLowerCase());
  const perChild = (key: string) =>
    Promise.all(children.map((child) => where(key, 'studentId', child.id))).then((lists) => lists.flat());

  const data: Record<string, Row[]> = {
    advance_users: [{ ...user }],
    advance_students: children,
    advance_student_attendance: await perChild('advance_student_attendance'),
    advance_exam_results: await perChild('advance_exam_results'),
    advance_assessments: toRows(await dbRequest('advance_assessments')),
    advance_settings: toRows(await dbRequest('advance_settings')),
    advance_announcements: [
      ...(await where('advance_announcements', 'target', 'all')),
      ...(await where('advance_announcements', 'target', 'parents')),
    ],
  };
  return COLLECTIONS.map((key) => data[key] ?? []);
}

/** Replaces the local copy with the database. Throws if anything cannot be read. */
export async function pullAll(user: User): Promise<void> {
  await queue;
  const results = user.role === 'parent' ? await readAsParent(user) : await readAsStaff();
  COLLECTIONS.forEach((key, i) => {
    const rows = results[i];
    rows.sort((a, b) => String(a.timestamp ?? a.createdAt ?? '').localeCompare(String(b.timestamp ?? b.createdAt ?? '')));
    rows.forEach((row) => {
      // The database drops empty lists, so restore them.
      if (key === 'advance_users') row.permissions ??= [];
      if (row.classLevel) row.classLevel = renameClass(row.classLevel);
    });
    localStorage.setItem(key, JSON.stringify(rows));
  });
}

export const clearLocalRecords = () => COLLECTIONS.forEach((key) => localStorage.removeItem(key));
