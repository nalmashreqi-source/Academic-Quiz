import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  NotFoundDomainException,
  UnauthorizedDomainException,
} from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';

export interface UpdateProfileCommand {
  userId: number;
  fullName?: string;
  email?: string;
}

@Injectable()
export class UpdateProfileUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async execute(command: UpdateProfileCommand): Promise<PublicUser> {
    const user = await this.users.findById(command.userId);
    if (!user) {
      throw new NotFoundDomainException('User not found');
    }
    if (!user.isActive) {
      throw new UnauthorizedDomainException('Account is inactive');
    }

    let nextFullName: string | undefined;
    if (command.fullName !== undefined) {
      nextFullName = command.fullName.trim();
      if (nextFullName.length < 2) {
        throw new BadRequestDomainException('Full name must be at least 2 characters');
      }
    }

    let nextEmail: string | undefined;
    if (command.email !== undefined) {
      nextEmail = command.email.trim().toLowerCase();
      if (nextEmail !== user.email) {
        const existing = await this.users.findByEmail(nextEmail);
        if (existing) {
          throw new ConflictDomainException('This email is already in use by another account');
        }
      }
    }

    const updated = await this.users.updateProfile(user.id, {
      ...(nextEmail !== undefined ? { email: nextEmail } : {}),
      ...(nextFullName !== undefined ? { fullName: nextFullName } : {}),
    });

    return updated.toPublic();
  }
}
