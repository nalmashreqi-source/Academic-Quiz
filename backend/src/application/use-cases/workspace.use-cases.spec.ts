import { User } from '../../domain/entities/user.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { UserRepository } from '../../domain/interfaces/user.repository.js';
import type {
  WorkspaceDataSnapshot,
  WorkspaceQueryRepository,
} from '../../domain/interfaces/workspace.repository.js';
import { GetInstructorWorkspaceUseCase } from './get-instructor-workspace.use-case.js';
import { GetWorkspaceOverviewUseCase } from './get-workspace-overview.use-case.js';

function makeUser(overrides: Partial<ConstructorParameters<typeof User>[0]> = {}) {
  return new User({
    id: 2,
    email: 'instructor@university.edu',
    fullName: 'Dr. Nada',
    passwordHash: 'salt:hashed',
    role: UserRole.INSTRUCTOR,
    isActive: true,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  });
}

function makeSnapshot(): WorkspaceDataSnapshot {
  const now = new Date('2026-12-10T00:00:00Z');
  return {
    metrics: {
      coursesCount: 2,
      groupsCount: 2,
      enrollmentsCount: 5,
      uniqueStudentsCount: 4,
      questionsCount: 10,
      examsCount: 2,
      publishedExamsCount: 1,
      draftExamsCount: 1,
      closedExamsCount: 0,
      attemptsCount: 3,
    },
    courses: [
      {
        id: 1,
        code: 'CS301',
        title: 'Software Engineering II',
        description: 'Core SE course',
        instructorId: 2,
        instructorName: 'Dr. Nada',
        studentsCount: 5,
        groupsCount: 2,
        questionsCount: 10,
        examsCount: 2,
        publishedExamsCount: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 2,
        code: 'CS302',
        title: 'Algorithms',
        description: null,
        instructorId: 2,
        instructorName: 'Dr. Nada',
        studentsCount: 0,
        groupsCount: 0,
        questionsCount: 0,
        examsCount: 0,
        publishedExamsCount: 0,
        createdAt: now,
        updatedAt: now,
      },
    ],
    recentUsers: [],
  };
}

function makeDeps() {
  const users: UserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    updateProfile: vi.fn(),
    updatePassword: vi.fn(),
    updateRole: vi.fn(),
    updateStatus: vi.fn(),
  };
  const workspaceQueries: WorkspaceQueryRepository = {
    getOverviewForUser: vi.fn().mockResolvedValue(makeSnapshot()),
  };
  return { users, workspaceQueries };
}

describe('Workspace use cases', () => {
  it('returns workspace overview for an active user without exposing passwordHash', async () => {
    const { users, workspaceQueries } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser());

    const useCase = new GetWorkspaceOverviewUseCase(users, workspaceQueries);
    const result = await useCase.execute(2);

    expect(result.scope).toBe(UserRole.INSTRUCTOR);
    expect(result.metrics.coursesCount).toBe(2);
    expect(result.courses).toHaveLength(2);
    expect('passwordHash' in result.owner).toBe(false);
    expect(workspaceQueries.getOverviewForUser).toHaveBeenCalledWith(2, UserRole.INSTRUCTOR);
  });

  it('rejects inactive or missing users in overview', async () => {
    const { users, workspaceQueries } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser({ isActive: false }));

    const useCase = new GetWorkspaceOverviewUseCase(users, workspaceQueries);
    await expect(useCase.execute(2)).rejects.toBeInstanceOf(UnauthorizedDomainException);
  });

  it('calculates course readiness percentages for instructor workspace', async () => {
    const { users, workspaceQueries } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser());

    const useCase = new GetInstructorWorkspaceUseCase(users, workspaceQueries);
    const result = await useCase.execute(2);

    expect(result.courses[0]?.readinessPercent).toBe(100);
    expect(result.courses[0]?.hasPublishedExam).toBe(true);
    expect(result.courses[1]?.readinessPercent).toBe(0);
    expect(result.courses[1]?.hasStudents).toBe(false);
    expect(result.readinessSummary).toEqual({
      totalCourses: 2,
      coursesWithStudents: 1,
      coursesWithGroups: 1,
      coursesWithQuestions: 1,
      coursesWithPublishedExams: 1,
    });
  });

  it('forbids students from accessing instructor workspace', async () => {
    const { users, workspaceQueries } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser({ role: UserRole.STUDENT }));

    const useCase = new GetInstructorWorkspaceUseCase(users, workspaceQueries);
    await expect(useCase.execute(2)).rejects.toBeInstanceOf(ForbiddenDomainException);
  });
});
