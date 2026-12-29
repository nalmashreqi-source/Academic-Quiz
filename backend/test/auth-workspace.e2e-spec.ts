import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PASSWORD_HASHER } from '../src/application/interfaces/password-hasher.interface.js';
import { TOKEN_SERVICE } from '../src/application/interfaces/token-service.interface.js';
import { ChangePasswordUseCase } from '../src/application/use-cases/change-password.use-case.js';
import { GetCurrentUserUseCase } from '../src/application/use-cases/get-current-user.use-case.js';
import { GetInstructorWorkspaceUseCase } from '../src/application/use-cases/get-instructor-workspace.use-case.js';
import { GetUserByIdUseCase } from '../src/application/use-cases/get-user-by-id.use-case.js';
import { GetWorkspaceOverviewUseCase } from '../src/application/use-cases/get-workspace-overview.use-case.js';
import { ListUsersUseCase } from '../src/application/use-cases/list-users.use-case.js';
import { LoginUseCase } from '../src/application/use-cases/login.use-case.js';
import { RegisterUseCase } from '../src/application/use-cases/register.use-case.js';
import { UpdateProfileUseCase } from '../src/application/use-cases/update-profile.use-case.js';
import { UpdateUserRoleUseCase } from '../src/application/use-cases/update-user-role.use-case.js';
import { UpdateUserStatusUseCase } from '../src/application/use-cases/update-user-status.use-case.js';
import { User } from '../src/domain/entities/user.entity.js';
import { UserRole } from '../src/domain/enums/user-role.enum.js';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../src/domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../src/domain/interfaces/user.repository.js';
import {
  WORKSPACE_QUERY_REPOSITORY,
  type WorkspaceQueryRepository,
} from '../src/domain/interfaces/workspace.repository.js';
import { JwtTokenService } from '../src/infrastructure/security/jwt-token.service.js';
import { ScryptPasswordHasher } from '../src/infrastructure/security/scrypt-password-hasher.service.js';
import { AuthController } from '../src/presentation/controllers/auth.controller.js';
import { UsersController } from '../src/presentation/controllers/users.controller.js';
import { WorkspaceController } from '../src/presentation/controllers/workspace.controller.js';
import { DomainExceptionFilter } from '../src/presentation/filters/domain-exception.filter.js';
import { ActiveUserGuard } from '../src/presentation/guards/active-user.guard.js';
import { JwtAuthGuard } from '../src/presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/presentation/guards/roles.guard.js';

describe('Auth, Authorization, Users & Workspace HTTP Integration', () => {
  let app: INestApplication<App>;
  let usersStore: User[];
  let nextUserId: number;
  let hasher: ScryptPasswordHasher;

  beforeEach(async () => {
    hasher = new ScryptPasswordHasher();
    const now = new Date('2026-12-01T00:00:00Z');
    nextUserId = 10;

    const [adminHash, instructorHash, studentHash] = await Promise.all([
      hasher.hash('AdminPassword123!'),
      hasher.hash('InstructorPassword123!'),
      hasher.hash('StudentPassword123!'),
    ]);

    usersStore = [
      new User({
        id: 1,
        email: 'admin@university.edu',
        fullName: 'System Admin',
        passwordHash: adminHash,
        role: UserRole.ADMIN,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }),
      new User({
        id: 2,
        email: 'instructor@university.edu',
        fullName: 'Dr. Nada',
        passwordHash: instructorHash,
        role: UserRole.INSTRUCTOR,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }),
      new User({
        id: 3,
        email: 'student@university.edu',
        fullName: 'Yasmin Student',
        passwordHash: studentHash,
        role: UserRole.STUDENT,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }),
      new User({
        id: 4,
        email: 'inactive@university.edu',
        fullName: 'Disabled User',
        passwordHash: studentHash,
        role: UserRole.STUDENT,
        isActive: false,
        createdAt: now,
        updatedAt: now,
      }),
    ];

    const userRepo: UserRepository = {
      async findByEmail(email) {
        return usersStore.find((u) => u.email === email) ?? null;
      },
      async findById(id) {
        return usersStore.find((u) => u.id === id) ?? null;
      },
      async findAll(filter) {
        const search = filter?.search?.trim().toLowerCase();
        return usersStore.filter((u) => {
          if (filter?.role && u.role !== filter.role) return false;
          if (filter?.isActive !== undefined && u.isActive !== filter.isActive) return false;
          if (
            search &&
            !u.fullName.toLowerCase().includes(search) &&
            !u.email.toLowerCase().includes(search)
          ) {
            return false;
          }
          return true;
        });
      },
      async create(data) {
        if (usersStore.some((u) => u.email === data.email)) {
          throw new ConflictDomainException('An account with this email already exists');
        }
        const created = new User({
          id: nextUserId++,
          email: data.email,
          fullName: data.fullName,
          passwordHash: data.passwordHash,
          role: data.role,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        usersStore.push(created);
        return created;
      },
      async updateProfile(id, data) {
        const idx = usersStore.findIndex((u) => u.id === id);
        if (idx === -1) throw new NotFoundDomainException('User not found');
        const current = usersStore[idx];
        const updated = new User({
          ...current,
          email: data.email ?? current.email,
          fullName: data.fullName ?? current.fullName,
          updatedAt: new Date(),
        });
        usersStore[idx] = updated;
        return updated;
      },
      async updatePassword(id, passwordHash) {
        const idx = usersStore.findIndex((u) => u.id === id);
        if (idx === -1) throw new NotFoundDomainException('User not found');
        const current = usersStore[idx];
        usersStore[idx] = new User({ ...current, passwordHash, updatedAt: new Date() });
      },
      async updateRole(id, role) {
        const idx = usersStore.findIndex((u) => u.id === id);
        if (idx === -1) throw new NotFoundDomainException('User not found');
        const current = usersStore[idx];
        const updated = new User({ ...current, role, updatedAt: new Date() });
        usersStore[idx] = updated;
        return updated;
      },
      async updateStatus(id, isActive) {
        const idx = usersStore.findIndex((u) => u.id === id);
        if (idx === -1) throw new NotFoundDomainException('User not found');
        const current = usersStore[idx];
        const updated = new User({ ...current, isActive, updatedAt: new Date() });
        usersStore[idx] = updated;
        return updated;
      },
    };

    const workspaceRepo: WorkspaceQueryRepository = {
      async getOverviewForUser(_userId, role) {
        return {
          metrics: {
            coursesCount: 1,
            groupsCount: 1,
            enrollmentsCount: 2,
            uniqueStudentsCount: 2,
            questionsCount: 4,
            examsCount: 1,
            publishedExamsCount: 1,
            draftExamsCount: 0,
            closedExamsCount: 0,
            attemptsCount: 1,
            ...(role === UserRole.ADMIN
              ? {
                  totalUsersCount: usersStore.length,
                  activeUsersCount: usersStore.filter((u) => u.isActive).length,
                  inactiveUsersCount: usersStore.filter((u) => !u.isActive).length,
                  adminsCount: usersStore.filter((u) => u.role === UserRole.ADMIN).length,
                  instructorsCount: usersStore.filter((u) => u.role === UserRole.INSTRUCTOR).length,
                  studentsCount: usersStore.filter((u) => u.role === UserRole.STUDENT).length,
                }
              : {}),
          },
          courses: [
            {
              id: 1,
              code: 'CS301',
              title: 'Software Engineering II',
              description: 'Clean architecture course',
              instructorId: 2,
              instructorName: 'Dr. Nada',
              studentsCount: 2,
              groupsCount: 1,
              questionsCount: 4,
              examsCount: 1,
              publishedExamsCount: 1,
              createdAt: now,
              updatedAt: now,
            },
          ],
          recentUsers: role === UserRole.ADMIN ? usersStore.map((u) => u.toPublic()) : [],
        };
      },
    };

    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'test-secret-key-must-be-at-least-32-bytes-long!',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [AuthController, UsersController, WorkspaceController],
      providers: [
        { provide: USER_REPOSITORY, useValue: userRepo },
        { provide: WORKSPACE_QUERY_REPOSITORY, useValue: workspaceRepo },
        { provide: PASSWORD_HASHER, useValue: hasher },
        { provide: TOKEN_SERVICE, useClass: JwtTokenService },
        RegisterUseCase,
        LoginUseCase,
        GetCurrentUserUseCase,
        GetUserByIdUseCase,
        GetWorkspaceOverviewUseCase,
        GetInstructorWorkspaceUseCase,
        UpdateProfileUseCase,
        ChangePasswordUseCase,
        ListUsersUseCase,
        UpdateUserRoleUseCase,
        UpdateUserStatusUseCase,
        JwtAuthGuard,
        ActiveUserGuard,
        RolesGuard,
        { provide: APP_FILTER, useClass: DomainExceptionFilter },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  async function loginAs(email: string, password: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password })
      .expect(200);
    return res.body.accessToken as string;
  }

  it('registers, validates password strength, updates profile, changes password, and logs out', async () => {
    // Rejects weak password (no digit)
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'new@university.edu',
        fullName: 'New Student',
        password: 'onlyletters',
      })
      .expect(400);

    // Rejects whitespace-only name
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'new@university.edu',
        fullName: '   ',
        password: 'ValidPassword123',
      })
      .expect(400);

    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: ' NewUser@University.edu ',
        fullName: ' New User ',
        password: 'ValidPassword123',
        role: 'STUDENT',
      })
      .expect(201);

    const token = registerRes.body.accessToken as string;
    expect(registerRes.body.user.email).toBe('newuser@university.edu');
    expect(registerRes.body.user.fullName).toBe('New User');
    expect('passwordHash' in registerRes.body.user).toBe(false);

    // Rejects null on UpdateProfileDto
    await request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: null })
      .expect(400);

    // Updates profile
    const updateRes = await request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Updated Name' })
      .expect(200);
    expect(updateRes.body.fullName).toBe('Updated Name');

    // Changes password
    await request(app.getHttpServer())
      .patch('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'ValidPassword123', newPassword: 'NewPassword456' })
      .expect(204);

    // Old password fails, new password works
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'newuser@university.edu', password: 'ValidPassword123' })
      .expect(401);

    await loginAs('newuser@university.edu', 'NewPassword456');

    // Logout acknowledges authenticated user
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
  });

  it('enforces live account status and role changes in ActiveUserGuard', async () => {
    const adminToken = await loginAs('admin@university.edu', 'AdminPassword123!');
    const studentToken = await loginAs('student@university.edu', 'StudentPassword123!');

    // Student cannot access /api/users
    await request(app.getHttpServer())
      .get('/api/users')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(403);

    // Admin deactivates student -> existing JWT immediately returns 401
    await request(app.getHttpServer())
      .patch('/api/users/3/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(401);

    // Admin can still view inactive user by ID; missing ID returns 404; invalid ID returns 400
    const inactiveRes = await request(app.getHttpServer())
      .get('/api/users/3')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(inactiveRes.body.isActive).toBe(false);

    await request(app.getHttpServer())
      .get('/api/users/999')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .get('/api/users/0')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);

    // Filter users by isActive=false
    const listRes = await request(app.getHttpServer())
      .get('/api/users?isActive=false')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(listRes.body).toHaveLength(2);
  });

  it('serves role-tailored workspace endpoints with strict RBAC', async () => {
    const adminToken = await loginAs('admin@university.edu', 'AdminPassword123!');
    const instructorToken = await loginAs('instructor@university.edu', 'InstructorPassword123!');
    const studentToken = await loginAs('student@university.edu', 'StudentPassword123!');

    const adminOverview = await request(app.getHttpServer())
      .get('/api/workspace/overview')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminOverview.body.metrics.totalUsersCount).toBe(4);
    expect(adminOverview.body.recentUsers.length).toBeGreaterThan(0);

    const instWorkspace = await request(app.getHttpServer())
      .get('/api/workspace/instructor')
      .set('Authorization', `Bearer ${instructorToken}`)
      .expect(200);
    expect(instWorkspace.body.courses[0].readinessPercent).toBe(100);

    // Student gets overview but is denied instructor workspace
    await request(app.getHttpServer())
      .get('/api/workspace/overview')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/workspace/instructor')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(403);

    // Unauthenticated denied
    await request(app.getHttpServer()).get('/api/workspace/overview').expect(401);
  });
});
