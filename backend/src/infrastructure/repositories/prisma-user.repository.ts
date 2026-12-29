import { Injectable } from '@nestjs/common';
import { User } from '../../domain/entities/user.entity.js';
import type { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type {
  CreateUserInput,
  UpdateUserProfileInput,
  UserListFilter,
  UserRepository,
} from '../../domain/interfaces/user.repository.js';
import type { User as PrismaUser } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import { isPrismaErrorCode } from './prisma-error.helper.js';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { email } });
    return record ? this.toDomain(record) : null;
  }

  async findById(id: number): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findAll(filter?: UserListFilter): Promise<User[]> {
    const search = filter?.search?.trim();
    const records = await this.prisma.user.findMany({
      where: {
        ...(filter?.role ? { role: filter.role } : {}),
        ...(filter?.isActive !== undefined ? { isActive: filter.isActive } : {}),
        ...(search
          ? {
              OR: [
                { fullName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async create(data: CreateUserInput): Promise<User> {
    try {
      const record = await this.prisma.user.create({
        data: {
          email: data.email,
          fullName: data.fullName,
          passwordHash: data.passwordHash,
          role: data.role,
        },
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictDomainException('An account with this email already exists');
      }
      throw error;
    }
  }

  async updateProfile(id: number, data: UpdateUserProfileInput): Promise<User> {
    try {
      const record = await this.prisma.user.update({
        where: { id },
        data,
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictDomainException('This email is already in use by another account');
      }
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('User not found');
      }
      throw error;
    }
  }

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    try {
      await this.prisma.user.update({
        where: { id },
        data: { passwordHash },
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('User not found');
      }
      throw error;
    }
  }

  async updateRole(id: number, role: UserRole): Promise<User> {
    try {
      const record = await this.prisma.user.update({
        where: { id },
        data: { role },
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('User not found');
      }
      throw error;
    }
  }

  async updateStatus(id: number, isActive: boolean): Promise<User> {
    try {
      const record = await this.prisma.user.update({
        where: { id },
        data: { isActive },
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('User not found');
      }
      throw error;
    }
  }

  private toDomain(record: PrismaUser): User {
    return new User({
      id: record.id,
      email: record.email,
      fullName: record.fullName,
      passwordHash: record.passwordHash,
      role: record.role as UserRole,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
