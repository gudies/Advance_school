import { ACCESS_AREAS, canManage, isRestricted } from '../../../constants/access';
import { newId } from '../../../utils/ids';
import React, { useRef, useState } from 'react';
import { useAdmin } from '../hooks/useAdmin';
import { useAuthStore } from '../../../stores/authStore';
import { useConfirmationStore } from '../../../stores/confirmationStore';
import { useNotificationStore } from '../../../stores/notificationStore';
import { PageWrapper } from '../../../components/layout/PageWrapper';
import { Card, CardBody } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { DataTable, Column } from '../../../components/data-display/DataTable';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { isCloud } from '../../../services/cloud';
import { User, UserRole, Permission } from '../../../types/auth';
import { UserPlus, Edit2, CheckCircle, XCircle, Trash2 } from 'lucide-react';

// There is exactly one super admin (the owner), so that role cannot be handed out
const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'parent', label: 'Parent' }
];

const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: ['manage_users', 'manage_students', 'manage_staff', 'manage_academics', 'view_reports'],
  admin: ['manage_students', 'manage_staff', 'manage_academics', 'view_reports'],
  teacher: ['enter_grades'],
  parent: ['view_own_child']
};

export default function UserManagementPage() {
  const { users, createUser, updateUser, toggleUserStatus, deleteUser } = useAdmin();
  const askConfirm = useConfirmationStore((state) => state.askConfirm);
  const { user: currentUser } = useAuthStore();
  const addToast = useNotificationStore((state) => state.addToast);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('teacher');
  const [blocked, setBlocked] = useState<Record<string, boolean>>({});
  // Typed by the owner and kept only while this page is open
  const [startPassword, setStartPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false); // blocks a second click before the screen updates

  const handleOpenCreateModal = () => {
    setEditingUser(null);
    setFirstName('');
    setLastName('');
    setEmail('');
    setRole('teacher');
    setBlocked({});
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    setEditingUser(user);
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setEmail(user.email);
    setRole(user.role);
    setBlocked(user.blocked ?? {});
    setIsModalOpen(true);
  };

  const handleRoleChange = (selectedRole: UserRole) => {
    setRole(selectedRole);
    setBlocked({});
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || busy.current) return;

    if (!firstName || !lastName || !email) {
      addToast({ type: 'error', message: 'Please fill in all required fields.' });
      return;
    }

    if (!editingUser && users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      addToast({ type: 'error', message: 'There is already an account with that email.' });
      return;
    }
    if (!editingUser && isCloud && startPassword.length < 8) {
      addToast({ type: 'error', message: 'Enter a starting password of at least 8 characters.' });
      return;
    }

    busy.current = true;
    setSaving(true);
    try {
      if (editingUser) {
        // Edit User
        const updated: User = {
          ...editingUser,
          firstName,
          lastName,
          email: editingUser.email,
          role,
          permissions: DEFAULT_ROLE_PERMISSIONS[role],
          blocked
        };
        updateUser(updated, currentUser.id, `${currentUser.firstName} ${currentUser.lastName}`);
        addToast({ type: 'success', message: 'User updated successfully!' });
      } else {
        // Create User
        const newUser: Omit<User, 'createdAt'> = {
          id: newId('usr'),
          firstName,
          lastName,
          email: email.trim().toLowerCase(),
          role,
          status: 'active',
          permissions: DEFAULT_ROLE_PERMISSIONS[role],
          blocked
        };
        await createUser(newUser, currentUser.id, `${currentUser.firstName} ${currentUser.lastName}`, startPassword);
        addToast({ type: 'success', message: isCloud ? 'User created. Give them the starting password; they will change it when they first sign in.' : 'User created successfully!' });
      }
      setIsModalOpen(false);
    } catch (err) {
      addToast({ type: 'error', message: err instanceof Error ? err.message : 'An error occurred while saving.' });
    }
    busy.current = false;
    setSaving(false);
  };

  const handleToggleStatus = (user: User) => {
    if (!currentUser) return;
    if (user.id === currentUser.id) {
      addToast({ type: 'error', message: 'You cannot deactivate your own account!' });
      return;
    }
    toggleUserStatus(user.id, user.status, currentUser.id, `${currentUser.firstName} ${currentUser.lastName}`);
    addToast({ 
      type: 'success', 
      message: `Account for ${user.firstName} ${user.lastName} has been ${user.status === 'active' ? 'deactivated' : 'activated'}.` 
    });
  };

  const handleDelete = (target: User) => {
    if (!currentUser) return;
    askConfirm({
      title: 'Delete this account?',
      message: `${target.firstName} ${target.lastName} (${target.email}) will be removed and can no longer use the portal. This cannot be undone. The email stays registered until its login is also deleted in the Firebase console.`,
      confirmLabel: 'Delete',
      type: 'danger',
      onConfirm: () => {
        deleteUser(target, currentUser.id, `${currentUser.firstName} ${currentUser.lastName}`);
        addToast({ type: 'success', message: 'Account deleted.' });
      },
    });
  };

  const columns: Column<User>[] = [
    {
      header: 'Name',
      accessorKey: 'firstName',
      sortable: true,
      cell: (item) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-950/30 text-primary-700 dark:text-primary-300 flex-center font-bold text-sm">
            {item.firstName[0]}{item.lastName[0]}
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-white">{item.firstName} {item.lastName}</div>
            <div className="text-xs text-slate-500">{item.email}</div>
          </div>
        </div>
      )
    },
    {
      header: 'Role',
      accessorKey: 'role',
      sortable: true,
      cell: (item) => {
        const roleColors: Record<UserRole, 'primary' | 'danger' | 'success' | 'warning' | 'neutral'> = {
          super_admin: 'danger',
          admin: 'primary',
          teacher: 'primary',
          parent: 'success',
        };
        return (
          <Badge variant={roleColors[item.role] || 'neutral'} className="capitalize">
            {item.role.replace('_', ' ')}
          </Badge>
        );
      }
    },
    {
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      cell: (item) => (
        <Badge variant={item.status === 'active' ? 'success' : 'danger'}>
          {item.status}
        </Badge>
      )
    },
    {
      header: 'Created At',
      accessorKey: 'createdAt',
      sortable: true,
      cell: (item) => new Date(item.createdAt).toLocaleDateString('en-GB')
    },
    {
      header: 'Actions',
      accessorKey: 'id',
      cell: (item) => currentUser && !canManage(currentUser, item) ? (
        <span className="text-xs text-slate-400">{item.id === currentUser.id ? 'You' : 'Owner access only'}</span>
      ) : (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => handleOpenEditModal(item)} title="Edit User">
            <Edit2 size={16} />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => handleToggleStatus(item)} 
            className={item.status === 'active' ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20' : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'}
            title={item.status === 'active' ? 'Deactivate Account' : 'Activate Account'}
          >
            {item.status === 'active' ? <XCircle size={16} /> : <CheckCircle size={16} />}
          </Button>
          {item.id !== currentUser?.id && (
            <Button variant="ghost" size="icon" onClick={() => handleDelete(item)} className="text-rose-600" title="Delete Account">
              <Trash2 size={16} />
            </Button>
          )}
        </div>
      )
    }
  ];

  const breadcrumbs = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Admin Panel' },
    { label: 'Users' }
  ];

  return (
    <PageWrapper 
      title="User Accounts Management" 
      subtitle="Configure system login credentials, and choose each person's role."
      breadcrumbs={breadcrumbs}
      action={
        <Button variant="primary" onClick={handleOpenCreateModal} leftIcon={<UserPlus size={18} />}>
          Add New User
        </Button>
      }
    >
      <Card>
        <CardBody>
          <DataTable 
            data={users} 
            columns={columns} 
            searchKey="email" 
            searchPlaceholder="Search user accounts by email..." 
            pageSize={10} 
          />
        </CardBody>
      </Card>

      {/* Create/Edit User Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? 'Edit User' : 'Register New User Account'}
        size="lg"
      >
        <form onSubmit={handleSaveUser} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="First Name *"
              placeholder="e.g. Kwame"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
            <Input
              label="Last Name *"
              placeholder="e.g. Asante"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Email Address *"
              type="email"
              placeholder="e.g. user@camiedbehills.edu.gh"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={!!editingUser} // Email acts as login identifier
            />
            {editingUser?.role === 'super_admin' ? (
              <Input label="Institutional Role" value="Super Admin" disabled />
            ) : (
              <Select
                label="Institutional Role *"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                options={currentUser && isRestricted(currentUser) ? ROLE_OPTIONS.filter((o) => o.value !== 'admin') : ROLE_OPTIONS}
              />
            )}
          </div>

          {!editingUser && isCloud && (
            <div>
              <Input
                label="Starting Password *"
                type="text"
                autoComplete="off"
                placeholder="At least 8 characters"
                value={startPassword}
                onChange={(e) => setStartPassword(e.target.value)}
              />
              <p className="text-xs text-slate-500 -mt-3">Give this to the person. They must change it the first time they sign in.</p>
            </div>
          )}

          {role === 'parent' && (
            <p className="text-xs text-slate-500">
              A parent sees the children whose guardian email is exactly this address. Set it on each child's record.
            </p>
          )}

          <fieldset className="border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <legend className="px-1 text-sm font-semibold">Privileges</legend>
            {ACCESS_AREAS[role] ? (
              <>
                <p className="text-xs text-slate-500 mb-3">Untick anything this person should not use.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {ACCESS_AREAS[role]!.map((area) => (
                    <label key={area.key} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!blocked[area.key]}
                        onChange={(e) => {
                          const next = { ...blocked };
                          if (e.target.checked) delete next[area.key];
                          else next[area.key] = true;
                          setBlocked(next);
                        }}
                        className="rounded text-primary-600 focus:ring-primary-500"
                      />
                      {area.label}
                    </label>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                {role === 'parent' ? 'Parents can only see their own child, so there is nothing to choose.' : 'The super administrator can use everything.'}
              </p>
            )}
          </fieldset>

          <div className="flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={saving} disabled={saving}>
              {editingUser ? 'Save Changes' : 'Create Account'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageWrapper>
  );
}
