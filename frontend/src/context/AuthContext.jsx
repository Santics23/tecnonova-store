import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getProfile, loginRequest, logoutRequest, registerRequest } from '../api/authService.js';
import { SESSION_EXPIRED_EVENT, TOKEN_KEY } from '../api/httpClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      return;
    }
    getProfile()
      .then(setUser)
      .catch(clearSession)
      .finally(() => setCheckingSession(false));
  }, [clearSession]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, clearSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, clearSession);
  }, [clearSession]);

  const startSession = useCallback(({ token, user: sessionUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const login = useCallback(async (credentials) => startSession(await loginRequest(credentials)), [startSession]);

  const register = useCallback(async (payload) => startSession(await registerRequest(payload)), [startSession]);

  const logout = useCallback(async () => {
    await logoutRequest().catch(() => null);
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      checkingSession,
      login,
      register,
      logout
    }),
    [user, checkingSession, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}
