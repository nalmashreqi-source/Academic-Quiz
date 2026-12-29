import { Inject, Injectable } from '@nestjs/common';
import type { WorkspaceOverview } from '../../domain/entities/workspace.entity.js';
import { UnauthorizedDomainException } from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';
import {
  WORKSPACE_QUERY_REPOSITORY,
  type WorkspaceQueryRepository,
} from '../../domain/interfaces/workspace.repository.js';

@Injectable()
export class GetWorkspaceOverviewUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(WORKSPACE_QUERY_REPOSITORY)
    private readonly workspaceQueries: WorkspaceQueryRepository,
  ) {}

  async execute(userId: number): Promise<WorkspaceOverview> {
    const user = await this.users.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedDomainException('User account not found or inactive');
    }

    const snapshot = await this.workspaceQueries.getOverviewForUser(user.id, user.role);

    return {
      owner: user.toPublic(),
      scope: user.role,
      metrics: snapshot.metrics,
      courses: snapshot.courses,
      recentUsers: snapshot.recentUsers,
    };
  }
}
