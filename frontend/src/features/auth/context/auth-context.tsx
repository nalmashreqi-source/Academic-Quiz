import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../../../services/api/api-client';
import { authApi } from '../services/auth-api';
import type { LoginPayload, PublicUser, RegisterPayload } from '../types/auth.types';
import { AuthContext, type AuthContextValue } from './auth-context-instance';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUserState] = useState<PublicUser | null>(null);

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUserState(null);
  }, []);

  const setUser = useCallback((nextUser: PublicUser) => {
    setUserState(nextUser);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    if (!token || user) {
      return;
    }

    let active = true;
    authApi
      .me()
      .then((profile) => {
        if (active) {
          setUserState(profile);
        }
      })
      .catch(() => {
        if (active) {
          logout();
        }
      });

    return () => {
      active = false;
    };
  }, [token, user, logout]);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await authApi.login(payload);
    setStoredToken(response.accessToken);
    setToken(response.accessToken);
    setUserState(response.user);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await authApi.register(payload);
    setStoredToken(response.accessToken);
    setToken(response.accessToken);
    setUserState(response.user);
  }, []);

  const isLoading = Boolean(token && !user);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      setUser,
      logout,
    }),
    [user, token, isLoading, login, register, setUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
