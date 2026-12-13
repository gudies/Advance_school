import { COLLECTIONS, pullAll, flushChanges } from './adapters/firebaseSync';
import { LocalStorageAdapter } from './adapters/localStorageAdapter';
import { isCloud } from './cloud';
import { User } from '../types/auth';

const APP = 'camied-behills-records';
// Logins and the audit log are never exported or restored: they control and record who did what
const RECORDS = COLLECTIONS.filter((key) => key !== 'advance_users' && key !== 'advance_activity_logs');

type Row = { id: string };
export interface Backup { app: string; version: 1; createdAt: string; data: Record<string, Row[]> }

export async function makeBackup(user: User): Promise<Backup> {
  if (isCloud) await pullAll(user); // the newest copy, including other people's changes
  const data = Object.fromEntries(RECORDS.map((key) => [key, new LocalStorageAdapter<Row>(key).getAll()]));
  return { app: APP, version: 1, createdAt: new Date().toISOString(), data };
}

/** Rejects anything that is not one of our backups. Ids become database paths, so they are checked too. */
export function readBackup(text: string): Backup {
  const wrong = new Error('That file is not a backup made by this app.');
  let backup: Backup;
  try { backup = JSON.parse(text); } catch { throw wrong; }
  if (backup?.app !== APP || backup.version !== 1 || typeof backup.data !== 'object' || !backup.data) throw wrong;
  for (const [key, rows] of Object.entries(backup.data)) {
    const safe = (row: Row) => typeof row?.id === 'string' && /^[^.#$[\]/?%]+$/.test(row.id);
    if (!RECORDS.includes(key) || !Array.isArray(rows) || !rows.every(safe)) throw wrong;
  }
  return backup;
}

export const countRecords = (backup: Backup) => Object.values(backup.data).reduce((n, rows) => n + rows.length, 0);

/** Puts back everything in the file. Records added since the backup are left alone. */
export async function restoreBackup(backup: Backup, user: User): Promise<number> {
  if (isCloud) await pullAll(user);
  for (const [key, rows] of Object.entries(backup.data)) {
    const adapter = new LocalStorageAdapter<Row>(key);
    const merged = new Map(adapter.getAll().map((row) => [row.id, row]));
    rows.forEach((row) => merged.set(row.id, row));
    adapter.replaceAll([...merged.values()]);
  }
  const failed = await flushChanges();
  if (isCloud) await pullAll(user);
  return failed;
}
