/**
 * Firebase sign-in and Realtime Database access over REST.
 * Cloud mode is on when both values are set; otherwise the app is a local demo.
 */
const API_KEY: string = import.meta.env.VITE_FIREBASE_API_KEY || '';
const DB_URL: string = (import.meta.env.VITE_FIREBASE_DB_URL || '').replace(/\/$/, '');
const SESSION_KEY = 'advance-session';

export const isCloud = !!(API_KEY && DB_URL);

interface Session {
  uid: string;
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

const readSession = (): Session | null => JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');

const saveSession = (uid: string, idToken: string, refreshToken: string, expiresIn: string) => {
  const session: Session = { uid, idToken, refreshToken, expiresAt: Date.now() + (Number(expiresIn) - 60) * 1000 };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
};

export const clearSession = () => localStorage.removeItem(SESSION_KEY);
export const hasSession = () => !!readSession();

const MESSAGES: Record<string, string> = {
  INVALID_LOGIN_CREDENTIALS: 'Invalid email or password',
  EMAIL_EXISTS: 'That email already has a login',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Try again later.',
  WEAK_PASSWORD: 'Choose a longer password',
  USER_DISABLED: 'This account has been disabled',
};

async function identity(action: string, body: object) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    const code = String(data?.error?.message || '').split(' ')[0];
    throw new Error(MESSAGES[code] || 'Sign-in service error. Please try again.');
  }
  return data;
}

export async function signIn(email: string, password: string): Promise<string> {
  const data = await identity('signInWithPassword', { email, password, returnSecureToken: true });
  saveSession(data.localId, data.idToken, data.refreshToken, data.expiresIn);
  return data.localId;
}

export const sendPasswordEmail = (email: string) => identity('sendOobCode', { requestType: 'PASSWORD_RESET', email });

/** Creates a login with a starting password, without replacing the current session. */
export async function createLogin(email: string, password: string): Promise<string> {
  const data = await identity('signUp', { email, password, returnSecureToken: true });
  return data.localId;
}

/** Changes the signed-in person's own password. */
export async function changePassword(password: string): Promise<void> {
  const { idToken } = await token();
  const data = await identity('update', { idToken, password, returnSecureToken: true });
  saveSession(data.localId, data.idToken, data.refreshToken, data.expiresIn);
}

async function token(): Promise<Session> {
  const session = readSession();
  if (!session) throw new Error('Please sign in again.');
  if (Date.now() < session.expiresAt) return session;

  const response = await fetch(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: session.refreshToken }),
  });
  if (!response.ok) throw new Error('Your session has ended. Please sign in again.');
  const data = await response.json();
  return saveSession(data.user_id, data.id_token, data.refresh_token, data.expires_in);
}

export const sessionUid = () => readSession()?.uid;

export async function dbRequest(path: string, method = 'GET', body?: unknown, query?: { orderBy: string; equalTo: string }) {
  const { idToken } = await token();
  const params = new URLSearchParams({ auth: idToken });
  if (query) {
    params.set('orderBy', JSON.stringify(query.orderBy));
    params.set('equalTo', JSON.stringify(query.equalTo));
  }
  const response = await fetch(`${DB_URL}/${path}.json?${params}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Database request failed (${response.status})`);
  return response.json();
}
