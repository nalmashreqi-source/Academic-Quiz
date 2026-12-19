import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './user.types.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, fullName: true, role: true },
    });
    return user;
  }

  async findCredentials(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        passwordHash: true,
      },
    });

    if (!user) {
      return null;
    }

    const { passwordHash, ...identity } = user;
    return { user: identity, passwordHash };
  }

  async createStudent(input: { email: string; fullName: string; passwordHash: string }): Promise<AuthUser> {
    try {
      return await this.prisma.user.create({
        data: {
          ...input,
          email: input.email.trim().toLowerCase(),
          role: UserRole.STUDENT,
        },
        select: { id: true, email: true, fullName: true, role: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  async list(): Promise<AuthUser[]> {
    return this.prisma.user.findMany({
      select: { id: true, email: true, fullName: true, role: true },
      orderBy: { id: 'asc' },
    });
  }

  async updateRole(id: number, role: UserRole): Promise<AuthUser> {
    try {
      return await this.prisma.user.update({
        where: { id },
        data: { role },
        select: { id: true, email: true, fullName: true, role: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('User not found');
      }
      throw error;
    }
  }
}
