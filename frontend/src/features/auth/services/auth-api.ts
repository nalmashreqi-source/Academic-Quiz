import { apiRequest } from '../../../services/api/api-client';
import type {
  AuthResponse,
  LoginPayload,
  PublicUser,
  RegisterPayload,
} from '../types/auth.types';

export const authApi = {
  login(payload: LoginPayload) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      data: payload,
      requiresAuth: false,
    });
  },

  register(payload: RegisterPayload) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      data: payload,
      requiresAuth: false,
    });
  },

  me() {
    return apiRequest<PublicUser>('/auth/me', {
      method: 'GET',
      requiresAuth: true,
    });
  },
};
