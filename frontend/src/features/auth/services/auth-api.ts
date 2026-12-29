import { apiRequest } from '../../../services/api/api-client';
import type {
  AuthResponse,
  ChangePasswordPayload,
  LoginPayload,
  PublicUser,
  RegisterPayload,
  UpdateProfilePayload,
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

  logout() {
    return apiRequest<void>('/auth/logout', {
      method: 'POST',
      requiresAuth: true,
    });
  },

  me() {
    return apiRequest<PublicUser>('/auth/me', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  updateProfile(payload: UpdateProfilePayload) {
    return apiRequest<PublicUser>('/auth/me', {
      method: 'PATCH',
      data: payload,
      requiresAuth: true,
    });
  },

  changePassword(payload: ChangePasswordPayload) {
    return apiRequest<void>('/auth/change-password', {
      method: 'PATCH',
      data: payload,
      requiresAuth: true,
    });
  },
};
