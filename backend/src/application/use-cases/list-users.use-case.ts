import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import {
  USER_REPOSITORY,
  type UserListFilter,
  type UserRepository,
} from '../../domain/interfaces/user.repository.js';

@Injectable()
export class ListUsersUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async execute(filter?: UserListFilter): Promise<PublicUser[]> {
    const list = await this.users.findAll(filter);
    return list.map((user) => user.toPublic());
  }
}
