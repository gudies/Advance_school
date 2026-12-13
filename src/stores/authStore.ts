import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthState, User, LoginCredentials } from '../types/auth';
import { isCloud, signIn, clearSession, dbRequest } from '../services/cloud';
import { pullAll, clearLocalRecords } from '../services/adapters/firebaseSync';

interface AuthStore extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
}

const PORTAL_ROLES = ['super_admin', 'admin', 'teacher', 'parent'];

const cloudLogin = async ({ email, password }: LoginCredentials): Promise<User> => {
  const uid = await signIn(email, password ?? '');
  try {
    const profile = await dbRequest(`profiles/${uid}`);
    if (!profile || profile.status !== 'active') throw new Error('This login has not been given access yet. Ask the school administrator.');
    if (!PORTAL_ROLES.includes(profile.role)) throw new Error('This account cannot use the portal.');
    const user: User = { ...profile, id: uid, permissions: profile.permissions ?? [] };
    await pullAll(user);
    return user;
  } catch (error) {
    clearSession();
    throw error;
  }
};

// Demo mode only: check against the sample users
const checkCredentials = async (credentials: LoginCredentials): Promise<User> => {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 800));
  
  const storedUsers = localStorage.getItem('advance_users');
  const users: User[] = storedUsers ? JSON.parse(storedUsers) : [];
  
  const user = users.find(u => u.email === credentials.email);
  if (!user || credentials.password !== `${user.role}123`) {
    throw new Error('Invalid email or password');
  }
  
  return user;
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const user = await (isCloud ? cloudLogin : checkCredentials)(credentials);
          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : 'Invalid email or password';
          set({ error: errMsg, isLoading: false });
        }
      },

      logout: () => {
        if (isCloud) {
          // Leave no school records behind on a shared computer
          clearSession();
          clearLocalRecords();
        }
        set({ user: null, isAuthenticated: false });
      },

      setUser: (user) => {
        set({ user, isAuthenticated: true });
      },
    }),
    {
      name: 'advance-auth',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);

/** The owner's account is shown to nobody but the owner. */
export const visibleUsers = (users: User[]) =>
  useAuthStore.getState().user?.role === 'super_admin' ? users : users.filter((u) => u.role !== 'super_admin');
