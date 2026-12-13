import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { owingStudents } from '../../services/fees';
import { money } from '../../types/finance';

/** Warns the office about unpaid fees. Shows nothing when no one owes. */
export function FeesAlert() {
  const owing = owingStudents();
  if (owing.length === 0) return null;
  const total = owing.reduce((sum, s) => sum + Math.round(s.owed * 100), 0) / 100;

  return (
    <div role="alert" className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800">
      <p className="font-semibold flex items-center gap-2">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        {owing.length} {owing.length === 1 ? 'student owes' : 'students owe'} fees: {money(total)} outstanding
      </p>
      <ul className="mt-2 text-sm space-y-1">
        {owing.slice(0, 5).map((s) => (
          <li key={s.id}>
            <Link className="underline" to={`/finance?student=${s.id}`}>{s.name}</Link> ({s.classLevel}): {money(s.owed)}
          </li>
        ))}
      </ul>
      <Link className="inline-block mt-2 text-sm font-semibold underline" to="/finance?owing=1">See everyone owing</Link>
    </div>
  );
}
