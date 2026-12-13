import { type UserRole } from '../types/auth';

export interface NavItem {
  label: string;
  path: string;
  icon: string;
  children?: NavItem[];
}

export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  super_admin: [
    { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
    { label: 'Admin Panel', path: '/admin', icon: 'Shield', children: [
      { label: 'User Management', path: '/admin/users', icon: 'Users' },
      { label: 'Settings', path: '/admin/settings', icon: 'Settings' },
      { label: 'Approvals', path: '/admin/approvals', icon: 'CheckCircle' },
      { label: 'Activity Log', path: '/admin/activity-log', icon: 'Activity' },
    ]},
    { label: 'Students', path: '/students', icon: 'GraduationCap', children: [
      { label: 'All Students', path: '/students', icon: 'Users' },
      { label: 'Enrollment', path: '/students/enroll', icon: 'UserPlus' },
      { label: 'Admissions', path: '/students/admissions', icon: 'ClipboardList' },
    ]},
    { label: 'Staff', path: '/staff', icon: 'Briefcase', children: [
      { label: 'All Staff', path: '/staff', icon: 'Users' },
      { label: 'Register Staff', path: '/staff/register', icon: 'UserPlus' },
      { label: 'Attendance', path: '/staff/attendance', icon: 'CalendarCheck' },
      { label: 'Leave Management', path: '/staff/leave', icon: 'CalendarOff' },
      { label: 'Departments', path: '/staff/departments', icon: 'Building2' },
    ]},
    { label: 'Academics', path: '/academics', icon: 'BookOpen', children: [
      { label: 'Overview', path: '/academics', icon: 'BarChart3' },
      { label: 'Exam Results', path: '/academics/results', icon: 'ClipboardList' },
      { label: 'Report Cards', path: '/academics/report-cards', icon: 'FileText' },
      { label: 'Assessments', path: '/academics/assessments', icon: 'PenTool' },
      { label: 'Attendance', path: '/academics/attendance', icon: 'CalendarCheck' },
    ]},
    { label: 'Finance', path: '/finance', icon: 'Wallet' },
    { label: 'Backup & Restore', path: '/backup', icon: 'DatabaseBackup' },
    { label: 'Communication', path: '/communication', icon: 'MessageSquare', children: [
      { label: 'Announcements', path: '/communication/announcements', icon: 'Megaphone' },
      { label: 'Messages', path: '/communication/messages', icon: 'Mail' },
      { label: 'Events', path: '/communication/events', icon: 'Calendar' },
    ]},
    { label: 'Reports', path: '/reports', icon: 'FileBarChart', children: [
      { label: 'Academic', path: '/reports/academic', icon: 'BookOpen' },
    ]},
  ],
  admin: [
    { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
    { label: 'User Management', path: '/admin/users', icon: 'Users' },
    { label: 'Students', path: '/students', icon: 'GraduationCap', children: [
      { label: 'All Students', path: '/students', icon: 'Users' },
      { label: 'Enrollment', path: '/students/enroll', icon: 'UserPlus' },
      { label: 'Admissions', path: '/students/admissions', icon: 'ClipboardList' },
    ]},
    { label: 'Staff', path: '/staff', icon: 'Briefcase', children: [
      { label: 'All Staff', path: '/staff', icon: 'Users' },
      { label: 'Register Staff', path: '/staff/register', icon: 'UserPlus' },
      { label: 'Attendance', path: '/staff/attendance', icon: 'CalendarCheck' },
      { label: 'Leave Management', path: '/staff/leave', icon: 'CalendarOff' },
      { label: 'Departments', path: '/staff/departments', icon: 'Building2' },
    ]},
    { label: 'Academics', path: '/academics', icon: 'BookOpen', children: [
      { label: 'Overview', path: '/academics', icon: 'BarChart3' },
      { label: 'Exam Results', path: '/academics/results', icon: 'ClipboardList' },
      { label: 'Report Cards', path: '/academics/report-cards', icon: 'FileText' },
      { label: 'Assessments', path: '/academics/assessments', icon: 'PenTool' },
      { label: 'Attendance', path: '/academics/attendance', icon: 'CalendarCheck' },
    ]},
    { label: 'Finance', path: '/finance', icon: 'Wallet' },
    { label: 'Backup & Restore', path: '/backup', icon: 'DatabaseBackup' },
    { label: 'Communication', path: '/communication', icon: 'MessageSquare', children: [
      { label: 'Announcements', path: '/communication/announcements', icon: 'Megaphone' },
      { label: 'Messages', path: '/communication/messages', icon: 'Mail' },
      { label: 'Events', path: '/communication/events', icon: 'Calendar' },
    ]},
    { label: 'Reports', path: '/reports', icon: 'FileBarChart', children: [
      { label: 'Academic', path: '/reports/academic', icon: 'BookOpen' },
    ]},
  ],
  teacher: [
    { label: 'Dashboard', path: '/teacher', icon: 'LayoutDashboard' },
    { label: 'My Classes', path: '/teacher/grades', icon: 'BookOpen' },
    { label: 'Attendance', path: '/teacher/attendance', icon: 'CalendarCheck' },
    { label: 'Timetable', path: '/teacher/timetable', icon: 'Clock' },
    { label: 'Assignments', path: '/teacher/assignments', icon: 'PenTool' },
    { label: 'Messages', path: '/teacher/messages', icon: 'MessageSquare' },
  ],
  parent: [
    { label: 'Dashboard', path: '/parent', icon: 'LayoutDashboard' },
    { label: 'Performance', path: '/parent/performance', icon: 'TrendingUp' },
    { label: 'Attendance', path: '/parent/attendance', icon: 'CalendarCheck' },
    { label: 'Announcements', path: '/parent/announcements', icon: 'Megaphone' },
  ],
};

export const ROLE_HOME: Record<UserRole, string> = {
  super_admin: '/dashboard',
  admin: '/dashboard',
  teacher: '/teacher',
  parent: '/parent',
};

const OFFICE_SECTIONS = ['dashboard', 'students', 'staff', 'academics', 'reports', 'communication', 'finance', 'backup'];

/** Top-level URL sections each role may open. */
export const ROLE_SECTIONS: Record<UserRole, string[]> = {
  super_admin: [...OFFICE_SECTIONS, 'admin', 'account'],
  admin: [...OFFICE_SECTIONS, 'admin', 'account'],
  teacher: ['teacher', 'account'],
  parent: ['parent', 'account'],
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Administrator',
  admin: 'Administrator',
  teacher: 'Teacher',
  parent: 'Parent',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  super_admin: 'var(--color-primary-600)',
  admin: 'var(--color-primary-500)',
  teacher: 'var(--color-accent-500)',
  parent: 'var(--color-info-500)',
};
