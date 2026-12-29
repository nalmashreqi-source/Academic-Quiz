import type {
  WorkspaceCourseSummary,
  WorkspaceOverviewMetrics,
} from '../entities/workspace.entity.js';
import type { PublicUser } from '../entities/user.entity.js';
import type { UserRole } from '../enums/user-role.enum.js';

export interface WorkspaceDataSnapshot {
  metrics: WorkspaceOverviewMetrics;
  courses: WorkspaceCourseSummary[];
  recentUsers: PublicUser[];
}

export interface WorkspaceQueryRepository {
  getOverviewForUser(userId: number, role: UserRole): Promise<WorkspaceDataSnapshot>;
}

export const WORKSPACE_QUERY_REPOSITORY = Symbol('WORKSPACE_QUERY_REPOSITORY');
