import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import {
  BadRequestDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';

export interface UpdateUserStatusCommand {
  targetUserId: number;
  actorId: number;
  isActive: boolean;
}

@Injectable()
export class UpdateUserStatusUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async execute(command: UpdateUserStatusCommand): Promise<PublicUser> {
    if (command.targetUserId === command.actorId && !command.isActive) {
      throw new BadRequestDomainException('Administrators cannot deactivate their own account');
    }

    const user = await this.users.findById(command.targetUserId);
    if (!user) {
      throw new NotFoundDomainException('User not found');
    }

    const updated = await this.users.updateStatus(user.id, command.isActive);
    return updated.toPublic();
  }
}
