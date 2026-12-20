import type { User } from '../entities/user.entity.js';
import type { UserRole } from '../enums/user-role.enum.js';

export interface CreateUserInput {
  email: string;
  fullName: string;
  passwordHash: string;
  role: UserRole;
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
  create(data: CreateUserInput): Promise<User>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
