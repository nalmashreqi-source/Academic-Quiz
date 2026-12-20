import { Injectable } from '@nestjs/common';
import { User } from '../../domain/entities/user.entity.js';
import type { UserRole } from '../../domain/enums/user-role.enum.js';
import type {
  CreateUserInput,
  UpdateUserProfileInput,
  UserListFilter,
  UserRepository,
} from '../../domain/interfaces/user.repository.js';
import type { User as PrismaUser } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';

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
    const record = await this.prisma.user.create({
      data: {
        email: data.email,
        fullName: data.fullName,
        passwordHash: data.passwordHash,
        role: data.role,
      },
    });
    return this.toDomain(record);
  }

  async updateProfile(id: number, data: UpdateUserProfileInput): Promise<User> {
    const record = await this.prisma.user.update({
      where: { id },
      data,
    });
    return this.toDomain(record);
  }

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  }

  async updateRole(id: number, role: UserRole): Promise<User> {
    const record = await this.prisma.user.update({
      where: { id },
      data: { role },
    });
    return this.toDomain(record);
  }

  async updateStatus(id: number, isActive: boolean): Promise<User> {
    const record = await this.prisma.user.update({
      where: { id },
      data: { isActive },
    });
    return this.toDomain(record);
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
