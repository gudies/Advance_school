import { newId } from '../../../utils/ids';
import { useState, useCallback, useMemo } from 'react';
import { LocalStorageAdapter } from '../../../services/adapters/localStorageAdapter';
import { getSettings, SchoolSettings } from '../../../services/settings';
export type { SchoolSettings };
import { isCloud, createLogin } from '../../../services/cloud';
import { visibleUsers } from '../../../stores/authStore';
import { User } from '../../../types/auth';
import { LeaveRequest } from '../../../types/staff';



export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export function useAdmin() {
  const usersAdapter = useMemo(() => new LocalStorageAdapter<User>('advance_users'), []);
  const leaveAdapter = useMemo(() => new LocalStorageAdapter<LeaveRequest>('advance_leave_requests'), []);
  const settingsAdapter = useMemo(() => new LocalStorageAdapter<SchoolSettings>('advance_settings'), []);
  const logsAdapter = useMemo(() => new LocalStorageAdapter<ActivityLog>('advance_activity_logs'), []);

  const [users, setUsers] = useState<User[]>(() => visibleUsers(usersAdapter.getAll()));
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() => leaveAdapter.getAll());
  const [settings, setSettings] = useState<SchoolSettings>(getSettings);
  const [logs, setLogs] = useState<ActivityLog[]>(() => logsAdapter.getAll().sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));

  const refreshUsers = useCallback(() => {
    setUsers(visibleUsers(usersAdapter.getAll()));
  }, [usersAdapter]);

  const refreshLeaveRequests = useCallback(() => {
    setLeaveRequests(leaveAdapter.getAll());
  }, [leaveAdapter]);

  const refreshLogs = useCallback(() => {
    setLogs(logsAdapter.getAll().sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
  }, [logsAdapter]);

  const logActivity = useCallback((userId: string, userName: string, action: string, details: string) => {
    const newLog: ActivityLog = {
      id: newId('log'),
      userId,
      userName,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    logsAdapter.create(newLog);
    refreshLogs();
  }, [logsAdapter, refreshLogs]);

  const createUser = useCallback(async (newUser: Omit<User, 'createdAt'>, actorId: string, actorName: string, password = '') => {
    const user: User = {
      ...newUser,
      id: isCloud ? await createLogin(newUser.email, password) : newUser.id,
      ...(isCloud ? { mustChangePassword: true } : {}),
      createdAt: new Date().toISOString()
    };
    usersAdapter.create(user);
    logActivity(actorId, actorName, 'CREATE_USER', `Created user ${user.firstName} ${user.lastName} (${user.role})`);
    refreshUsers();
  }, [usersAdapter, logActivity, refreshUsers]);

  const updateUser = useCallback((updatedUser: User, actorId: string, actorName: string) => {
    usersAdapter.update(updatedUser.id, updatedUser);
    logActivity(actorId, actorName, 'UPDATE_USER', `Updated user ${updatedUser.firstName} ${updatedUser.lastName} (${updatedUser.role})`);
    refreshUsers();
  }, [usersAdapter, logActivity, refreshUsers]);

  /** Removes the person's profile, which is what gives their login access. */
  const deleteUser = useCallback((target: User, actorId: string, actorName: string) => {
    usersAdapter.delete(target.id);
    logActivity(actorId, actorName, 'DELETE_USER', `Deleted user ${target.firstName} ${target.lastName} (${target.role})`);
    refreshUsers();
  }, [usersAdapter, logActivity, refreshUsers]);

  const toggleUserStatus = useCallback((userId: string, currentStatus: User['status'], actorId: string, actorName: string) => {
    const nextStatus: User['status'] = currentStatus === 'active' ? 'inactive' : 'active';
    const existing = usersAdapter.getById(userId);
    if (existing) {
      const updated = { ...existing, status: nextStatus };
      usersAdapter.update(userId, updated);
      logActivity(actorId, actorName, nextStatus === 'active' ? 'ACTIVATE_USER' : 'DEACTIVATE_USER', `Changed status of ${existing.firstName} ${existing.lastName} to ${nextStatus}`);
      refreshUsers();
    }
  }, [usersAdapter, logActivity, refreshUsers]);

  const saveSettings = useCallback((newSettings: SchoolSettings, actorId: string, actorName: string) => {
    const all = settingsAdapter.getAll();
    if (all.length > 0) {
      settingsAdapter.update(all[0].id, newSettings);
    } else {
      settingsAdapter.create(newSettings);
    }
    setSettings(newSettings);
    logActivity(actorId, actorName, 'UPDATE_SETTINGS', `Updated global school settings: Term=${newSettings.activeTerm}, Year=${newSettings.academicYear}`);
  }, [settingsAdapter, logActivity]);

  const approveLeave = useCallback((leaveId: string, _reviewerId: string, actorId: string, actorName: string) => {
    const req = leaveAdapter.getById(leaveId);
    if (req) {
      const updated: LeaveRequest = {
        ...req,
        status: 'approved'
      };
      leaveAdapter.update(leaveId, updated);
      logActivity(actorId, actorName, 'APPROVE_LEAVE', `Approved leave request for staff ID ${req.staffId} (${req.type})`);
      refreshLeaveRequests();
    }
  }, [leaveAdapter, logActivity, refreshLeaveRequests]);

  const rejectLeave = useCallback((leaveId: string, _reviewerId: string, remarks: string, actorId: string, actorName: string) => {
    const req = leaveAdapter.getById(leaveId);
    if (req) {
      const updated: LeaveRequest = {
        ...req,
        status: 'rejected',
        reason: req.reason ? `${req.reason} (Rejected: ${remarks})` : `Rejected: ${remarks}`
      };
      leaveAdapter.update(leaveId, updated);
      logActivity(actorId, actorName, 'REJECT_LEAVE', `Rejected leave request for staff ID ${req.staffId} (${req.type})`);
      refreshLeaveRequests();
    }
  }, [leaveAdapter, logActivity, refreshLeaveRequests]);

  return {
    users,
    leaveRequests,
    settings,
    logs,
    createUser,
    updateUser,
    toggleUserStatus,
    deleteUser,
    saveSettings,
    approveLeave,
    rejectLeave,
    logActivity,
    refreshUsers,
    refreshLeaveRequests,
    refreshLogs
  };
}
