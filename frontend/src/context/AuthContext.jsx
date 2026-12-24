import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiError, fetchCurrentUser, loginUser, registerUser } from '../lib/api.js';

const TOKEN_KEY = 'eventsphere.auth.token';
const AuthContext = createContext(null);

function readStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function storeToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be blocked. The session still works in memory.
  }
}

export function AuthProvider({ children }) {
  const initialToken = useRef(readStoredToken());
  const [token, setToken] = useState(initialToken.current);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(initialToken.current ? 'loading' : 'ready');
  const [authError, setAuthError] = useState('');
  const requestId = useRef(0);

  const verifySession = useCallback(async (activeToken) => {
    if (!activeToken) {
      setUser(null);
      setStatus('ready');
      return;
    }

    const id = ++requestId.current;
    setStatus('loading');
    setAuthError('');

    try {
      const data = await fetchCurrentUser(activeToken);
      if (requestId.current !== id) return;
      setUser(data.user);
      setStatus('ready');
    } catch (error) {
      if (requestId.current !== id) return;

      // A rejected token is no longer useful. Drop it.
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        storeToken('');
        setToken('');
        setUser(null);
        setStatus('ready');
        return;
      }

      setAuthError(error instanceof ApiError ? error.message : 'Cannot check your session.');
      setStatus('error');
    }
  }, []);

  // Check a saved token once on load. Login and register set the session directly.
  useEffect(() => {
    if (initialToken.current) {
      verifySession(initialToken.current);
    }
  }, [verifySession]);

  const startSession = useCallback((data) => {
    requestId.current += 1;
    storeToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthError('');
    setStatus('ready');
    return data.user;
  }, []);

  const login = useCallback(
    async (email, password) => startSession(await loginUser({ email, password })),
    [startSession]
  );

  const register = useCallback(
    async (payload) => startSession(await registerUser(payload)),
    [startSession]
  );

  const logout = useCallback(() => {
    requestId.current += 1;
    storeToken('');
    setToken('');
    setUser(null);
    setAuthError('');
    setStatus('ready');
  }, []);

  const retrySession = useCallback(() => verifySession(token), [verifySession, token]);

  const value = useMemo(
    () => ({
      user,
      token,
      status,
      authError,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      retrySession,
    }),
    [user, token, status, authError, login, register, logout, retrySession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
