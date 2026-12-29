import type { User } from '../entities/user.entity.js';
import type { UserRole } from '../enums/user-role.enum.js';

export interface CreateUserInput {
  email: string;
  fullName: string;
  passwordHash: string;
  role: UserRole;
}

export interface UpdateUserProfileInput {
  email?: string;
  fullName?: string;
}

export interface UserListFilter {
  role?: UserRole;
  search?: string;
  isActive?: boolean;
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
  findAll(filter?: UserListFilter): Promise<User[]>;
  create(data: CreateUserInput): Promise<User>;
  updateProfile(id: number, data: UpdateUserProfileInput): Promise<User>;
  updatePassword(id: number, passwordHash: string): Promise<void>;
  updateRole(id: number, role: UserRole): Promise<User>;
  updateStatus(id: number, isActive: boolean): Promise<User>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
