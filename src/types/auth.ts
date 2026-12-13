import { ID, DateString, Status } from './common';

export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'parent';

export type Permission = 
  | 'manage_users' 
  | 'manage_students' 
  | 'manage_staff' 
  | 'manage_academics' 
  | 'view_reports'
  | 'view_own_child'
  | 'enter_grades';

export interface User {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  avatar?: string;
  status: Status;
  lastLogin?: DateString;
  createdAt: DateString;
  permissions: Permission[];
  /** Areas the owner has switched off for this account. */
  blocked?: Record<string, boolean>;
  /** Set while the person still has the password they were given. */
  mustChangePassword?: boolean;
}

export interface LoginCredentials {
  email: string;
  password?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface ActivityLog {
  id: ID;
  userId: ID;
  userName: string;
  action: string;
  module: string;
  details?: string;
  ipAddress?: string;
  timestamp: DateString;
}
