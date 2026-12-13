import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';
import { api, setUnauthorizedHandler } from '../lib/api';
import { authStorage } from '../lib/authStorage';

export default function AuthProvider({ children }) {
  // Start from whatever was saved, so a page refresh keeps you logged in.
  const [session, setSession] = useState(() => authStorage.read());

  const logout = useCallback(() => {
    authStorage.clear();
    setSession(null);
  }, []);

  const login = useCallback(async (credentials) => {
    const { user, token } = await api.login(credentials);
    const next = { user, token };
    authStorage.write(next);
    setSession(next);
    return user;
  }, []);

  // The backend's register does not return a token, so we log in right after.
  const register = useCallback(
    async ({ name, email, password }) => {
      await api.register({ name, email, password });
      return login({ email, password });
    },
    [login]
  );

  // If the server says our token is no longer valid, log out.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.token),
      isAdmin: session?.user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}