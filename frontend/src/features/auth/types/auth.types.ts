export type UserRole = 'ADMIN' | 'INSTRUCTOR' | 'STUDENT';

export interface PublicUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: PublicUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  fullName: string;
  password: string;
  role: 'STUDENT' | 'INSTRUCTOR';
}

export interface UpdateProfilePayload {
  fullName?: string;
  email?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
