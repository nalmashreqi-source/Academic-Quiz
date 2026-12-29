import { Inject, Injectable } from '@nestjs/common';
import {
  BadRequestDomainException,
  NotFoundDomainException,
  UnauthorizedDomainException,
} from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../interfaces/password-hasher.interface.js';

export interface ChangePasswordCommand {
  userId: number;
  currentPassword: string;
  newPassword: string;
}

@Injectable()
export class ChangePasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(command: ChangePasswordCommand): Promise<void> {
    const user = await this.users.findById(command.userId);
    if (!user) {
      throw new NotFoundDomainException('User not found');
    }
    if (!user.isActive) {
      throw new UnauthorizedDomainException('Account is inactive');
    }

    const isCurrentValid = await this.passwordHasher.verify(
      command.currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedDomainException('Current password is incorrect');
    }

    if (command.currentPassword === command.newPassword) {
      throw new BadRequestDomainException('New password must be different from current password');
    }

    const nextHash = await this.passwordHasher.hash(command.newPassword);
    await this.users.updatePassword(user.id, nextHash);
  }
}
