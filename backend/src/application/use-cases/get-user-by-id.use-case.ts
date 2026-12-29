import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import { NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';

@Injectable()
export class GetUserByIdUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async execute(userId: number): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundDomainException('User not found');
    }
    return user.toPublic();
  }
}
