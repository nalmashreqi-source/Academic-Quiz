import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import {
  ConflictDomainException,
  NotFoundDomainException,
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
      ...(command.fullName !== undefined ? { fullName: command.fullName.trim() } : {}),
    });

    return updated.toPublic();
  }
}
