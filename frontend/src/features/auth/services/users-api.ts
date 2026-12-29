import { apiRequest } from '../../../services/api/api-client';
import type { PublicUser, UserRole } from '../types/auth.types';

export interface ListUsersParams {
  role?: UserRole;
  search?: string;
  isActive?: boolean;
}

export const usersApi = {
  list(params?: ListUsersParams) {
    return apiRequest<PublicUser[]>('/users', {
      method: 'GET',
      params,
    });
  },

  getById(userId: number) {
    return apiRequest<PublicUser>(`/users/${userId}`, {
      method: 'GET',
    });
  },

  updateRole(userId: number, role: UserRole) {
    return apiRequest<PublicUser>(`/users/${userId}/role`, {
      method: 'PATCH',
      data: { role },
    });
  },

  updateStatus(userId: number, isActive: boolean) {
    return apiRequest<PublicUser>(`/users/${userId}/status`, {
      method: 'PATCH',
      data: { isActive },
    });
  },
};
