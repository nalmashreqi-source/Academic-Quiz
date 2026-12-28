import { createContext } from 'react';
import type { LoginPayload, PublicUser, RegisterPayload } from '../types/auth.types';

export interface AuthContextValue {
  user: PublicUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  setUser: (user: PublicUser) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
