import { type INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  TOKEN_SERVICE,
  type TokenPayload,
  type TokenService,
} from '../src/application/interfaces/token-service.interface.js';
import { AssignStudentGroupUseCase } from '../src/application/use-cases/assign-student-group.use-case.js';
import { CreateCourseUseCase } from '../src/application/use-cases/create-course.use-case.js';
import { CreateGroupUseCase } from '../src/application/use-cases/create-group.use-case.js';
import { DeleteCourseUseCase } from '../src/application/use-cases/delete-course.use-case.js';
import { DeleteGroupUseCase } from '../src/application/use-cases/delete-group.use-case.js';
import { EnrollStudentUseCase } from '../src/application/use-cases/enroll-student.use-case.js';
import { GetCourseUseCase } from '../src/application/use-cases/get-course.use-case.js';
import { ListCourseGroupsUseCase } from '../src/application/use-cases/list-course-groups.use-case.js';
import { ListCourseStudentsUseCase } from '../src/application/use-cases/list-course-students.use-case.js';
import { ListCoursesUseCase } from '../src/application/use-cases/list-courses.use-case.js';
import { UnenrollStudentUseCase } from '../src/application/use-cases/unenroll-student.use-case.js';
import { UpdateCourseUseCase } from '../src/application/use-cases/update-course.use-case.js';
import { UpdateGroupUseCase } from '../src/application/use-cases/update-group.use-case.js';
import { Course } from '../src/domain/entities/course.entity.js';
import { type EnrolledStudent, Enrollment } from '../src/domain/entities/enrollment.entity.js';
import { Group } from '../src/domain/entities/group.entity.js';
import { User } from '../src/domain/entities/user.entity.js';
import { UserRole } from '../src/domain/enums/user-role.enum.js';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../src/domain/exceptions/domain.exception.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../src/domain/interfaces/course.repository.js';
import {
  ENROLLMENT_REPOSITORY,
  type EnrollmentRepository,
} from '../src/domain/interfaces/enrollment.repository.js';
import {
  GROUP_REPOSITORY,
  type GroupRepository,
} from '../src/domain/interfaces/group.repository.js';
import { USER_REPOSITORY, type UserRepository } from '../src/domain/interfaces/user.repository.js';
import { CoursesController } from '../src/presentation/controllers/courses.controller.js';
import { GroupsController } from '../src/presentation/controllers/groups.controller.js';
import { DomainExceptionFilter } from '../src/presentation/filters/domain-exception.filter.js';
import { JwtAuthGuard } from '../src/presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/presentation/guards/roles.guard.js';

const TOKENS: Record<string, TokenPayload> = {
  admin: { sub: 1, email: 'admin@university.edu', role: UserRole.ADMIN },
  instructor1: { sub: 2, email: 'inst1@university.edu', role: UserRole.INSTRUCTOR },
  instructor2: { sub: 3, email: 'inst2@university.edu', role: UserRole.INSTRUCTOR },
  student1: { sub: 10, email: 'student1@university.edu', role: UserRole.STUDENT },
  student2: { sub: 11, email: 'student2@university.edu', role: UserRole.STUDENT },
};

describe('Courses & Students HTTP Integration (in-memory repositories)', () => {
  let app: INestApplication<App>;
  let coursesStore: Course[];
  let groupsStore: Group[];
  let enrollmentsStore: Enrollment[];
  let usersStore: User[];
  let assessmentDepsByCourse: Map<
    number,
    { examsCount: number; questionsCount: number; attemptsCount: number }
  >;
  let nextCourseId: number;
  let nextGroupId: number;
  let nextEnrollmentId: number;

  const authHeader = (tokenKey: keyof typeof TOKENS) => ({
    Authorization: `Bearer ${tokenKey}`,
  });

  beforeEach(async () => {
    const now = new Date('2026-12-01T00:00:00Z');
    nextCourseId = 3;
    nextGroupId = 2;
    nextEnrollmentId = 2;
    assessmentDepsByCourse = new Map();

    usersStore = [
      new User({
        id: 2,
        email: 'inst1@university.edu',
        fullName: 'Instructor One',
        passwordHash: 'hash',
        role: UserRole.INSTRUCTOR,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }),
      new User({
        id: 10,
        email: 'student1@university.edu',
        fullName: 'Student One',
        passwordHash: 'hash',
        role: UserRole.STUDENT,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }),
      new User({
        id: 11,
        email: 'student2@university.edu',
        fullName: 'Student Two',
        passwordHash: 'hash',
        role: UserRole.STUDENT,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }),
      new User({
        id: 12,
        email: 'inactive@university.edu',
        fullName: 'Inactive Student',
        passwordHash: 'hash',
        role: UserRole.STUDENT,
        isActive: false,
        createdAt: now,
        updatedAt: now,
      }),
    ];

    coursesStore = [
      new Course({
        id: 1,
        code: 'CS301',
        title: 'Software Engineering II',
        description: 'Initial description',
        instructorId: 2,
        createdAt: now,
        updatedAt: now,
      }),
      new Course({
        id: 2,
        code: 'CS302',
        title: 'Operating Systems',
        description: null,
        instructorId: 3,
        createdAt: now,
        updatedAt: now,
      }),
    ];

    groupsStore = [
      new Group({
        id: 1,
        courseId: 2,
        name: 'Other Course Group',
        description: null,
        createdAt: now,
        updatedAt: now,
      }),
    ];

    enrollmentsStore = [
      new Enrollment({
        id: 1,
        courseId: 1,
        studentId: 10,
        groupId: null,
        enrolledAt: now,
      }),
    ];

    const courseRepo: CourseRepository = {
      async findById(id) {
        return coursesStore.find((c) => c.id === id) ?? null;
      },
      async findByCode(code) {
        return coursesStore.find((c) => c.code === code) ?? null;
      },
      async findAll() {
        return [...coursesStore];
      },
      async findByInstructor(instructorId) {
        return coursesStore.filter((c) => c.instructorId === instructorId);
      },
      async findByStudent(studentId) {
        const courseIds = new Set(
          enrollmentsStore.filter((e) => e.studentId === studentId).map((e) => e.courseId),
        );
        return coursesStore.filter((c) => courseIds.has(c.id));
      },
      async countAssessmentDependencies(courseId) {
        return (
          assessmentDepsByCourse.get(courseId) ?? {
            examsCount: 0,
            questionsCount: 0,
            attemptsCount: 0,
          }
        );
      },
      async create(data) {
        if (coursesStore.some((c) => c.code === data.code)) {
          throw new ConflictDomainException(`Course code "${data.code}" is already in use`);
        }
        const created = new Course({
          id: nextCourseId++,
          code: data.code,
          title: data.title,
          description: data.description,
          instructorId: data.instructorId,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        coursesStore.push(created);
        return created;
      },
      async update(id, data) {
        const index = coursesStore.findIndex((c) => c.id === id);
        if (index === -1) {
          throw new NotFoundDomainException('Course not found');
        }
        if (data.code && coursesStore.some((c) => c.code === data.code && c.id !== id)) {
          throw new ConflictDomainException(`Course code "${data.code}" is already in use`);
        }
        const current = coursesStore[index];
        const updated = new Course({
          ...current,
          code: data.code ?? current.code,
          title: data.title ?? current.title,
          description: data.description !== undefined ? data.description : current.description,
          updatedAt: new Date(),
        });
        coursesStore[index] = updated;
        return updated;
      },
      async delete(id) {
        const index = coursesStore.findIndex((c) => c.id === id);
        if (index === -1) {
          throw new NotFoundDomainException('Course not found');
        }
        coursesStore.splice(index, 1);
      },
      async deleteIfNoAssessments(id) {
        const exists = coursesStore.some((c) => c.id === id);
        if (!exists) {
          throw new NotFoundDomainException('Course not found');
        }
        const deps = assessmentDepsByCourse.get(id);
        if (deps && (deps.examsCount > 0 || deps.questionsCount > 0 || deps.attemptsCount > 0)) {
          throw new ConflictDomainException(
            `Cannot delete course while it has ${deps.examsCount} exam(s), ${deps.questionsCount} question(s), and ${deps.attemptsCount} attempt(s)`,
          );
        }
        const index = coursesStore.findIndex((c) => c.id === id);
        coursesStore.splice(index, 1);
      },
    };

    const groupRepo: GroupRepository = {
      async findById(id) {
        return groupsStore.find((g) => g.id === id) ?? null;
      },
      async findByCourseAndId(courseId, groupId) {
        return groupsStore.find((g) => g.courseId === courseId && g.id === groupId) ?? null;
      },
      async findByCourseAndName(courseId, name) {
        return (
          groupsStore.find(
            (g) => g.courseId === courseId && g.name.toLowerCase() === name.toLowerCase(),
          ) ?? null
        );
      },
      async listByCourse(courseId) {
        return groupsStore
          .filter((g) => g.courseId === courseId)
          .map((g) => ({
            ...g,
            studentsCount: enrollmentsStore.filter(
              (e) => e.courseId === courseId && e.groupId === g.id,
            ).length,
            examsCount: 0,
          }));
      },
      async countDependencies(courseId, groupId) {
        const exists = groupsStore.some((g) => g.courseId === courseId && g.id === groupId);
        if (!exists) {
          throw new NotFoundDomainException('Group not found in this course');
        }
        return {
          studentsCount: enrollmentsStore.filter(
            (e) => e.courseId === courseId && e.groupId === groupId,
          ).length,
          examsCount: 0,
        };
      },
      async create(data) {
        if (groupsStore.some((g) => g.courseId === data.courseId && g.name === data.name)) {
          throw new ConflictDomainException(`Group "${data.name}" already exists in this course`);
        }
        const created = new Group({
          id: nextGroupId++,
          courseId: data.courseId,
          name: data.name,
          description: data.description,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        groupsStore.push(created);
        return created;
      },
      async update(courseId, groupId, data) {
        const index = groupsStore.findIndex((g) => g.courseId === courseId && g.id === groupId);
        if (index === -1) {
          throw new NotFoundDomainException('Group not found in this course');
        }
        const current = groupsStore[index];
        const updated = new Group({
          ...current,
          name: data.name ?? current.name,
          description: data.description !== undefined ? data.description : current.description,
          updatedAt: new Date(),
        });
        groupsStore[index] = updated;
        return updated;
      },
      async delete(courseId, groupId) {
        const index = groupsStore.findIndex((g) => g.courseId === courseId && g.id === groupId);
        if (index === -1) {
          throw new NotFoundDomainException('Group not found in this course');
        }
        groupsStore.splice(index, 1);
      },
    };

    const enrollmentRepo: EnrollmentRepository = {
      async findByCourseAndStudent(courseId, studentId) {
        return (
          enrollmentsStore.find((e) => e.courseId === courseId && e.studentId === studentId) ?? null
        );
      },
      async listStudentsByCourse(courseId): Promise<EnrolledStudent[]> {
        return enrollmentsStore
          .filter((e) => e.courseId === courseId)
          .map((e) => {
            const student = usersStore.find((u) => u.id === e.studentId)!;
            const group = e.groupId ? groupsStore.find((g) => g.id === e.groupId) : undefined;
            return {
              enrollmentId: e.id,
              studentId: student.id,
              fullName: student.fullName,
              email: student.email,
              groupId: group?.id ?? null,
              groupName: group?.name ?? null,
              enrolledAt: e.enrolledAt,
            };
          });
      },
      async enroll(courseId, studentId) {
        if (enrollmentsStore.some((e) => e.courseId === courseId && e.studentId === studentId)) {
          throw new ConflictDomainException('Student is already enrolled in this course');
        }
        const created = new Enrollment({
          id: nextEnrollmentId++,
          courseId,
          studentId,
          groupId: null,
          enrolledAt: new Date(),
        });
        enrollmentsStore.push(created);
        return created;
      },
      async assignGroup(courseId, studentId, groupId) {
        const index = enrollmentsStore.findIndex(
          (e) => e.courseId === courseId && e.studentId === studentId,
        );
        if (index === -1) {
          throw new NotFoundDomainException('Student is not enrolled in this course');
        }
        const current = enrollmentsStore[index];
        const updated = new Enrollment({
          ...current,
          groupId,
        });
        enrollmentsStore[index] = updated;
        return updated;
      },
      async unenroll(courseId, studentId) {
        const index = enrollmentsStore.findIndex(
          (e) => e.courseId === courseId && e.studentId === studentId,
        );
        if (index === -1) {
          throw new NotFoundDomainException('Student is not enrolled in this course');
        }
        enrollmentsStore.splice(index, 1);
      },
    };

    const userRepo: UserRepository = {
      async findByEmail(email) {
        return usersStore.find((u) => u.email === email) ?? null;
      },
      async findById(id) {
        return usersStore.find((u) => u.id === id) ?? null;
      },
      async findAll() {
        return [...usersStore];
      },
      create: vi.fn(),
      updateProfile: vi.fn(),
      updatePassword: vi.fn(),
      updateRole: vi.fn(),
      updateStatus: vi.fn(),
    };

    const tokenService: TokenService = {
      signAccessToken: vi.fn(),
      async verifyAccessToken(token) {
        const payload = TOKENS[token];
        if (!payload) {
          throw new UnauthorizedException('Invalid access token');
        }
        return payload;
      },
    };

    const moduleFixture = await Test.createTestingModule({
      controllers: [CoursesController, GroupsController],
      providers: [
        { provide: COURSE_REPOSITORY, useValue: courseRepo },
        { provide: GROUP_REPOSITORY, useValue: groupRepo },
        { provide: ENROLLMENT_REPOSITORY, useValue: enrollmentRepo },
        { provide: USER_REPOSITORY, useValue: userRepo },
        { provide: TOKEN_SERVICE, useValue: tokenService },
        CreateCourseUseCase,
        ListCoursesUseCase,
        GetCourseUseCase,
        UpdateCourseUseCase,
        DeleteCourseUseCase,
        EnrollStudentUseCase,
        ListCourseStudentsUseCase,
        UnenrollStudentUseCase,
        CreateGroupUseCase,
        ListCourseGroupsUseCase,
        UpdateGroupUseCase,
        DeleteGroupUseCase,
        AssignStudentGroupUseCase,
        JwtAuthGuard,
        RolesGuard,
        { provide: APP_FILTER, useClass: DomainExceptionFilter },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    // Mirror main.ts prefix and ValidationPipe without modifying shared app files.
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

  it('rejects unauthenticated requests with 401', async () => {
    await request(app.getHttpServer()).get('/api/courses').expect(401);
  });

  it('creates a course, normalizes code, rejects invalid payloads and duplicates', async () => {
    await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('student1'))
      .send({ code: 'SE202', title: 'Database Systems' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('instructor1'))
      .send({ code: '   ', title: 'Database Systems' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('instructor1'))
      .send({ code: null, title: 'Database Systems' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('instructor1'))
      .send({ code: 'SE202', title: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('instructor1'))
      .send({ code: 'SE202', title: null })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('instructor1'))
      .send({ code: 'SE202', title: 'Database Systems', extraField: true })
      .expect(400);

    const created = await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('instructor1'))
      .send({ code: ' se202 ', title: ' Database Systems ', description: '  SQL  ' })
      .expect(201);

    expect(created.body).toMatchObject({
      code: 'SE202',
      title: 'Database Systems',
      description: 'SQL',
      instructorId: 2,
    });

    await request(app.getHttpServer())
      .post('/api/courses')
      .set(authHeader('instructor1'))
      .send({ code: 'se202', title: 'Duplicate' })
      .expect(409);
  });

  it('lists and retrieves courses with role checks and positive integer route validation', async () => {
    await request(app.getHttpServer())
      .get('/api/courses/0')
      .set(authHeader('admin'))
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/courses/-5')
      .set(authHeader('admin'))
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/courses/abc')
      .set(authHeader('admin'))
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/courses/999')
      .set(authHeader('admin'))
      .expect(404);

    const instList = await request(app.getHttpServer())
      .get('/api/courses')
      .set(authHeader('instructor1'))
      .expect(200);
    expect(instList.body).toHaveLength(1);

    const otherInstList = await request(app.getHttpServer())
      .get('/api/courses')
      .set(authHeader('instructor2'))
      .expect(200);
    expect(otherInstList.body).toHaveLength(1);
    expect(otherInstList.body[0].id).toBe(2);

    await request(app.getHttpServer())
      .get('/api/courses/1')
      .set(authHeader('student1'))
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/courses/1')
      .set(authHeader('student2'))
      .expect(403);
  });

  it('updates a course, allows clearing description with null, and rejects null/blank code or title', async () => {
    await request(app.getHttpServer())
      .patch('/api/courses/1')
      .set(authHeader('instructor1'))
      .send({ code: null })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/courses/1')
      .set(authHeader('instructor1'))
      .send({ title: null })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/courses/1')
      .set(authHeader('instructor1'))
      .send({ code: '  ' })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/courses/1')
      .set(authHeader('instructor1'))
      .send({ title: '  ' })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/courses/1')
      .set(authHeader('instructor2'))
      .send({ title: 'Hijacked' })
      .expect(403);

    const cleared = await request(app.getHttpServer())
      .patch('/api/courses/1')
      .set(authHeader('instructor1'))
      .send({ description: null })
      .expect(200);

    expect(cleared.body.description).toBeNull();
    expect(cleared.body.code).toBe('CS301');
  });

  it('manages student enrollments with full validation and authorization checks', async () => {
    await request(app.getHttpServer())
      .get('/api/courses/1/students')
      .set(authHeader('student1'))
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/courses/1/students')
      .set(authHeader('instructor2'))
      .expect(403);

    const listBefore = await request(app.getHttpServer())
      .get('/api/courses/1/students')
      .set(authHeader('instructor1'))
      .expect(200);
    expect(listBefore.body).toHaveLength(1);

    await request(app.getHttpServer())
      .post('/api/courses/1/students')
      .set(authHeader('instructor1'))
      .send({ email: 'student1@university.edu' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/courses/1/students')
      .set(authHeader('instructor1'))
      .send({ email: 'inst1@university.edu' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/courses/1/students')
      .set(authHeader('instructor1'))
      .send({ email: 'inactive@university.edu' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/courses/1/students')
      .set(authHeader('instructor1'))
      .send({ email: 'nobody@university.edu' })
      .expect(404);

    const enrolled = await request(app.getHttpServer())
      .post('/api/courses/1/students')
      .set(authHeader('instructor1'))
      .send({ email: 'student2@university.edu' })
      .expect(201);
    expect(enrolled.body).toMatchObject({ studentId: 11, email: 'student2@university.edu' });

    await request(app.getHttpServer())
      .delete('/api/courses/1/students/0')
      .set(authHeader('instructor1'))
      .expect(400);

    await request(app.getHttpServer())
      .delete('/api/courses/1/students/11')
      .set(authHeader('instructor2'))
      .expect(403);

    await request(app.getHttpServer())
      .delete('/api/courses/1/students/11')
      .set(authHeader('instructor1'))
      .expect(204);

    await request(app.getHttpServer())
      .delete('/api/courses/1/students/11')
      .set(authHeader('instructor1'))
      .expect(404);
  });

  it('deletes a course with 204 for owner and blocks non-owner, linked assessments, and missing course', async () => {
    await request(app.getHttpServer())
      .delete('/api/courses/1')
      .set(authHeader('instructor2'))
      .expect(403);

    assessmentDepsByCourse.set(1, { examsCount: 1, questionsCount: 0, attemptsCount: 0 });
    await request(app.getHttpServer())
      .delete('/api/courses/1')
      .set(authHeader('instructor1'))
      .expect(409);

    assessmentDepsByCourse.delete(1);
    await request(app.getHttpServer())
      .delete('/api/courses/1')
      .set(authHeader('instructor1'))
      .expect(204);

    await request(app.getHttpServer())
      .delete('/api/courses/1')
      .set(authHeader('admin'))
      .expect(404);
  });

  it('manages course groups and student group assignments with validation and guards', async () => {
    await request(app.getHttpServer())
      .post('/api/courses/1/groups')
      .set(authHeader('student1'))
      .send({ name: 'Group A' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/courses/1/groups')
      .set(authHeader('instructor2'))
      .send({ name: 'Group A' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/courses/1/groups')
      .set(authHeader('instructor1'))
      .send({ name: '   ' })
      .expect(400);

    const groupA = await request(app.getHttpServer())
      .post('/api/courses/1/groups')
      .set(authHeader('instructor1'))
      .send({ name: ' Group A ', description: ' Morning ' })
      .expect(201);

    expect(groupA.body).toMatchObject({ courseId: 1, name: 'Group A', description: 'Morning' });

    await request(app.getHttpServer())
      .post('/api/courses/1/groups')
      .set(authHeader('instructor1'))
      .send({ name: 'group a' })
      .expect(409);

    const groupB = await request(app.getHttpServer())
      .post('/api/courses/1/groups')
      .set(authHeader('instructor1'))
      .send({ name: 'Group B' })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/courses/1/groups/${groupA.body.id}`)
      .set(authHeader('instructor1'))
      .send({ name: null })
      .expect(400);

    const updatedGroupA = await request(app.getHttpServer())
      .patch(`/api/courses/1/groups/${groupA.body.id}`)
      .set(authHeader('instructor1'))
      .send({ description: null })
      .expect(200);
    expect(updatedGroupA.body.description).toBeNull();

    // Cross-course group update and assignment must be rejected.
    await request(app.getHttpServer())
      .patch('/api/courses/1/groups/1')
      .set(authHeader('instructor1'))
      .send({ name: 'Steal' })
      .expect(404);

    await request(app.getHttpServer())
      .patch('/api/courses/1/students/10/group')
      .set(authHeader('instructor1'))
      .send({ groupId: 1 })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/courses/1/students/10/group')
      .set(authHeader('instructor1'))
      .send({ groupId: 0 })
      .expect(400);

    const assigned = await request(app.getHttpServer())
      .patch('/api/courses/1/students/10/group')
      .set(authHeader('instructor1'))
      .send({ groupId: groupA.body.id })
      .expect(200);
    expect(assigned.body).toMatchObject({ groupId: groupA.body.id, groupName: 'Group A' });

    await request(app.getHttpServer())
      .delete(`/api/courses/1/groups/${groupA.body.id}`)
      .set(authHeader('instructor1'))
      .expect(409);

    const moved = await request(app.getHttpServer())
      .patch('/api/courses/1/students/10/group')
      .set(authHeader('instructor1'))
      .send({ groupId: groupB.body.id })
      .expect(200);
    expect(moved.body).toMatchObject({ groupId: groupB.body.id, groupName: 'Group B' });

    const unassigned = await request(app.getHttpServer())
      .patch('/api/courses/1/students/10/group')
      .set(authHeader('instructor1'))
      .send({ groupId: null })
      .expect(200);
    expect(unassigned.body).toMatchObject({ groupId: null, groupName: null });

    await request(app.getHttpServer())
      .delete(`/api/courses/1/groups/${groupA.body.id}`)
      .set(authHeader('instructor1'))
      .expect(204);

    await request(app.getHttpServer())
      .delete(`/api/courses/1/groups/${groupB.body.id}`)
      .set(authHeader('instructor1'))
      .expect(204);
  });
});
