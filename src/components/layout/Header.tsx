import { Link } from 'react-router-dom';
import { isCloud } from '../../services/cloud';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { useConfirmationStore } from '../../stores/confirmationStore';
import { useIsNarrow } from '../../hooks/useIsNarrow';
import { Menu, Sun, Moon, LogOut, KeyRound } from 'lucide-react';

export default function Header() {
  const { logout } = useAuthStore();
  const { isSidebarOpen, toggleSidebar, theme, toggleTheme } = useUIStore();
  const { askConfirm } = useConfirmationStore();
  const isNarrow = useIsNarrow();

  return (
    <header 
      className="fixed top-0 right-0 bg-surface-primary/80 backdrop-blur-md border-b border-border-secondary z-[150] flex items-center justify-between px-4 transition-all duration-300"
      style={{ 
        height: 'var(--header-height)',
        left: isNarrow ? 0 : isSidebarOpen ? 'var(--sidebar-width)' : 'var(--sidebar-collapsed-width)'
      }}
    >
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={toggleSidebar}
          aria-label="Menu"
          className="p-2 rounded-md text-secondary hover:bg-surface-tertiary transition-colors"
        >
          <Menu size={20} />
        </button>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button 
          onClick={toggleTheme}
          className="p-2 rounded-full text-secondary hover:bg-surface-tertiary transition-colors"
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        {isCloud && (
          <Link to="/account" title="Change password" className="flex items-center gap-2 p-2 rounded-md text-secondary hover:bg-surface-tertiary transition-colors">
            <KeyRound size={18} />
            <span className="text-sm font-medium hidden sm:block">Password</span>
          </Link>
        )}

        <div className="h-8 w-[1px] bg-border-secondary mx-1"></div>

        <button 
          onClick={() => askConfirm({
            title: 'Sign Out',
            message: 'Are you sure you want to log out of the school management dashboard?',
            confirmLabel: 'Logout',
            type: 'danger',
            onConfirm: logout
          })}
          className="flex items-center gap-2 p-2 rounded-md text-secondary hover:bg-danger-50 hover:text-danger-600 transition-colors"
          title="Sign Out"
        >
          <LogOut size={18} />
          <span className="text-sm font-medium hidden sm:block">Logout</span>
        </button>
      </div>
    </header>
  );
}
