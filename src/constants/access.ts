import { User, UserRole } from '../types/auth';

export interface AccessArea {
  /** Stored on the account under `blocked` when unticked; database.rules.json uses the same names. */
  key: string;
  label: string;
  path: string;
}

/** What the owner can switch off for one account. Nothing stored means everything for the role is allowed. */
export const ACCESS_AREAS: Partial<Record<UserRole, AccessArea[]>> = {
  admin: [
    { key: 'users', label: 'User accounts', path: '/admin/users' },
    { key: 'students', label: 'Students and admissions', path: '/students' },
    { key: 'staff', label: 'Staff records', path: '/staff' },
    { key: 'academics', label: 'Academics', path: '/academics' },
    { key: 'finance', label: 'Fees and staff payments', path: '/finance' },
    { key: 'communication', label: 'Announcements, messages and events', path: '/communication' },
    { key: 'reports', label: 'Reports', path: '/reports' },
    { key: 'backup', label: 'Backup and restore', path: '/backup' },
  ],
  teacher: [
    { key: 'academics', label: 'Enter marks', path: '/teacher/grades' },
    { key: 'attendance', label: 'Mark attendance', path: '/teacher/attendance' },
    { key: 'assignments', label: 'Assignments', path: '/teacher/assignments' },
    { key: 'communication', label: 'Messages', path: '/teacher/messages' },
  ],
};

export const can = (user: User, key: string) => !user.blocked?.[key];

/** In the admin panel, administrators get user accounts only; the rest is the owner's. */
const ownerOnly = (user: User, pathname: string) =>
  user.role === 'admin' && pathname.startsWith('/admin/') && pathname !== '/admin/users';

export const canOpen = (user: User, pathname: string) =>
  !ownerOnly(user, pathname) && !(ACCESS_AREAS[user.role] ?? []).some(
    (area) => !can(user, area.key) && (pathname === area.path || pathname.startsWith(`${area.path}/`))
  );

/** An administrator with something switched off cannot manage other administrators. */
export const isRestricted = (user: User) => user.role === 'admin' && Object.values(user.blocked ?? {}).some(Boolean);

export const canManage = (actor: User, target: User) =>
  actor.role === 'super_admin' ||
  (actor.role === 'admin' && target.id !== actor.id && target.role !== 'super_admin' &&
    !(isRestricted(actor) && target.role === 'admin'));
