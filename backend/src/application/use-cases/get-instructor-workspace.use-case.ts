import { Inject, Injectable } from '@nestjs/common';
import type {
  InstructorWorkspace,
  WorkspaceCourseReadiness,
} from '../../domain/entities/workspace.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';
import {
  WORKSPACE_QUERY_REPOSITORY,
  type WorkspaceQueryRepository,
} from '../../domain/interfaces/workspace.repository.js';

@Injectable()
export class GetInstructorWorkspaceUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(WORKSPACE_QUERY_REPOSITORY)
    private readonly workspaceQueries: WorkspaceQueryRepository,
  ) {}

  async execute(userId: number): Promise<InstructorWorkspace> {
    const user = await this.users.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedDomainException('User account not found or inactive');
    }

    if (user.role !== UserRole.INSTRUCTOR && user.role !== UserRole.ADMIN) {
      throw new ForbiddenDomainException('Only instructors and administrators can access this workspace');
    }

    const snapshot = await this.workspaceQueries.getOverviewForUser(user.id, user.role);

    const courses: WorkspaceCourseReadiness[] = snapshot.courses.map((course) => {
      const hasStudents = course.studentsCount > 0;
      const hasGroups = course.groupsCount > 0;
      const hasQuestions = course.questionsCount > 0;
      const hasPublishedExam = course.publishedExamsCount > 0;
      const completedSteps = [hasStudents, hasGroups, hasQuestions, hasPublishedExam].filter(
        Boolean,
      ).length;

      return {
        ...course,
        hasStudents,
        hasGroups,
        hasQuestions,
        hasPublishedExam,
        readinessPercent: Math.round((completedSteps / 4) * 100),
      };
    });

    return {
      owner: user.toPublic(),
      metrics: snapshot.metrics,
      courses,
      readinessSummary: {
        totalCourses: courses.length,
        coursesWithStudents: courses.filter((course) => course.hasStudents).length,
        coursesWithGroups: courses.filter((course) => course.hasGroups).length,
        coursesWithQuestions: courses.filter((course) => course.hasQuestions).length,
        coursesWithPublishedExams: courses.filter((course) => course.hasPublishedExam).length,
      },
    };
  }
}
