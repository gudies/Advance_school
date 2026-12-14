import { canOpen } from '../../constants/access';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { ROLE_HOME, ROLE_SECTIONS } from '../../constants/roles';
import { useUIStore } from '../../stores/uiStore';
import Sidebar from './Sidebar';
import Header from './Header';
import { useIsNarrow } from '../../hooks/useIsNarrow';
import { ChangePasswordForm } from '../../features/auth/ChangePasswordForm';

export default function DashboardLayout() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { pathname } = useLocation();
  const { isSidebarOpen } = useUIStore();
  const isNarrow = useIsNarrow();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // A given password must be replaced before anything else is shown
  if (user.mustChangePassword) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-4 bg-surface-secondary">
        <h1 className="text-xl font-bold">Choose your own password</h1>
        <p className="text-sm text-secondary text-center">You signed in with a starting password. Change it to continue.</p>
        <ChangePasswordForm />
        <button type="button" onClick={logout} className="text-sm underline">Logout</button>
      </div>
    );
  }

  if (!ROLE_SECTIONS[user.role].includes(pathname.split('/')[1]) || !canOpen(user, pathname)) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  return (
    <div className="min-h-screen bg-surface-secondary text-text-primary" style={{ minHeight: '100vh', backgroundColor: 'var(--color-surface-secondary)', color: 'var(--color-text-primary)' }}>
      <Sidebar />
      <Header />
      
      <main 
        className="transition-all duration-300 relative"
        style={{ 
          marginLeft: isNarrow ? 0 : isSidebarOpen ? 'var(--sidebar-width)' : 'var(--sidebar-collapsed-width)',
          minWidth: 0,
          paddingTop: 'var(--header-height)',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div className="!p-4 sm:!p-6 lg:!p-8 flex-1 min-w-0 max-w-[1600px] w-full mx-auto">
          {/* Outlet renders the child route component */}
          <Outlet />
        </div>
      </main>
    </div>
  );
}
