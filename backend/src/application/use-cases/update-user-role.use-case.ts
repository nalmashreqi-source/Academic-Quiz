import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import type { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';

export interface UpdateUserRoleCommand {
  targetUserId: number;
  actorId: number;
  role: UserRole;
}

@Injectable()
export class UpdateUserRoleUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async execute(command: UpdateUserRoleCommand): Promise<PublicUser> {
    if (command.targetUserId === command.actorId) {
      throw new BadRequestDomainException('Administrators cannot change their own role');
    }

    const user = await this.users.findById(command.targetUserId);
    if (!user) {
      throw new NotFoundDomainException('User not found');
    }

    const updated = await this.users.updateRole(user.id, command.role);
    return updated.toPublic();
  }
}
