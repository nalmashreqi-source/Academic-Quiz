import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { ExamEligibilityService } from '../src/application/services/exam-eligibility.service.js';
import { DeleteCourseUseCase } from '../src/application/use-cases/delete-course.use-case.js';
import { UserRole } from '../src/domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  ForbiddenDomainException,
} from '../src/domain/exceptions/domain.exception.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { PrismaCourseRepository } from '../src/infrastructure/repositories/prisma-course.repository.js';
import { PrismaEnrollmentRepository } from '../src/infrastructure/repositories/prisma-enrollment.repository.js';
import { PrismaGroupRepository } from '../src/infrastructure/repositories/prisma-group.repository.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function isLocalFatmaTestDatabase(urlString: string | undefined): urlString is string {
  if (!urlString) {
    return false;
  }
  try {
    const parsed = new URL(urlString);
    const dbName = parsed.pathname.replace(/^\//, '');
    return LOCAL_HOSTS.has(parsed.hostname) && dbName === 'academia_quiz_fatma_test';
  } catch {
    return false;
  }
}

const testDbUrl = process.env.TEST_DATABASE_URL;
const describePg = isLocalFatmaTestDatabase(testDbUrl) ? describe : describe.skip;

interface TestFixture {
  instructorId: number;
  studentId: number;
  courseAId: number;
  courseBId: number;
  examIds: number[];
  questionIds: number[];
}

describePg('PostgreSQL Groups Constraints & Eligibility (local academia_quiz_fatma_test)', () => {
  let prisma: PrismaService;
  let courseRepo: PrismaCourseRepository;
  let groupRepo: PrismaGroupRepository;
  let enrollmentRepo: PrismaEnrollmentRepository;
  let deleteCourseUseCase: DeleteCourseUseCase;
  let eligibilityService: ExamEligibilityService;
  let fixture: TestFixture;

  beforeAll(async () => {
    const config = new ConfigService({ DATABASE_URL: testDbUrl });
    prisma = new PrismaService(config);
    await prisma.onModuleInit();

    courseRepo = new PrismaCourseRepository(prisma);
    groupRepo = new PrismaGroupRepository(prisma);
    enrollmentRepo = new PrismaEnrollmentRepository(prisma);
    deleteCourseUseCase = new DeleteCourseUseCase(courseRepo);
    eligibilityService = new ExamEligibilityService(enrollmentRepo, groupRepo);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.onModuleDestroy();
    }
  });

  beforeEach(async () => {
    const suffix = randomUUID().slice(0, 8);
    const instructor = await prisma.user.create({
      data: {
        email: `pg-inst-${suffix}@test.local`,
        fullName: 'PG Test Instructor',
        passwordHash: 'test-hash',
        role: 'INSTRUCTOR',
      },
    });
    const student = await prisma.user.create({
      data: {
        email: `pg-stud-${suffix}@test.local`,
        fullName: 'PG Test Student',
        passwordHash: 'test-hash',
        role: 'STUDENT',
      },
    });
    const courseA = await prisma.course.create({
      data: {
        code: `PGA-${suffix}`.slice(0, 32).toUpperCase(),
        title: 'PG Test Course A',
        instructorId: instructor.id,
      },
    });
    const courseB = await prisma.course.create({
      data: {
        code: `PGB-${suffix}`.slice(0, 32).toUpperCase(),
        title: 'PG Test Course B',
        instructorId: instructor.id,
      },
    });

    await enrollmentRepo.enroll(courseA.id, student.id);

    fixture = {
      instructorId: instructor.id,
      studentId: student.id,
      courseAId: courseA.id,
      courseBId: courseB.id,
      examIds: [],
      questionIds: [],
    };
  });

  afterEach(async () => {
    if (!fixture) {
      return;
    }
    // Remove only rows created by this test case in FK dependency order.
    if (fixture.examIds.length > 0) {
      await prisma.exam.deleteMany({ where: { id: { in: fixture.examIds } } });
    }
    if (fixture.questionIds.length > 0) {
      await prisma.question.deleteMany({ where: { id: { in: fixture.questionIds } } });
    }
    await prisma.enrollment.deleteMany({
      where: {
        courseId: { in: [fixture.courseAId, fixture.courseBId] },
        studentId: fixture.studentId,
      },
    });
    await prisma.group.deleteMany({
      where: { courseId: { in: [fixture.courseAId, fixture.courseBId] } },
    });
    await prisma.course.deleteMany({
      where: { id: { in: [fixture.courseAId, fixture.courseBId] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [fixture.instructorId, fixture.studentId] } },
    });
  });

  it('supports multiple groups per course and allows the same name across different courses', async () => {
    const groupA1 = await groupRepo.create({
      courseId: fixture.courseAId,
      name: 'Section 1',
      description: 'Morning',
    });
    const groupA2 = await groupRepo.create({
      courseId: fixture.courseAId,
      name: 'Section 2',
      description: null,
    });
    const groupB1 = await groupRepo.create({
      courseId: fixture.courseBId,
      name: 'Section 1',
      description: null,
    });

    expect(groupA1.id).not.toBe(groupA2.id);
    expect(groupB1.courseId).toBe(fixture.courseBId);
  });

  it('blocks duplicate group names case-insensitively and under concurrent requests', async () => {
    const results = await Promise.allSettled([
      groupRepo.create({
        courseId: fixture.courseAId,
        name: 'Alpha Team',
        description: null,
      }),
      groupRepo.create({
        courseId: fixture.courseAId,
        name: ' alpha team ',
        description: null,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(ConflictDomainException);
  });

  it('allows the same student to belong to groups in different courses independently', async () => {
    await enrollmentRepo.enroll(fixture.courseBId, fixture.studentId);

    const groupA = await groupRepo.create({
      courseId: fixture.courseAId,
      name: 'Group A',
      description: null,
    });
    const groupB = await groupRepo.create({
      courseId: fixture.courseBId,
      name: 'Group B',
      description: null,
    });

    const assignedA = await enrollmentRepo.assignGroup(
      fixture.courseAId,
      fixture.studentId,
      groupA.id,
    );
    const assignedB = await enrollmentRepo.assignGroup(
      fixture.courseBId,
      fixture.studentId,
      groupB.id,
    );

    expect(assignedA.groupId).toBe(groupA.id);
    expect(assignedB.groupId).toBe(groupB.id);

    await expect(
      eligibilityService.checkEligibility({
        courseId: fixture.courseAId,
        studentId: fixture.studentId,
        examGroupId: groupA.id,
      }),
    ).resolves.toMatchObject({ eligible: true, reason: 'ELIGIBLE' });

    await expect(
      eligibilityService.checkEligibility({
        courseId: fixture.courseBId,
        studentId: fixture.studentId,
        examGroupId: groupB.id,
      }),
    ).resolves.toMatchObject({ eligible: true, reason: 'ELIGIBLE' });

    await expect(
      eligibilityService.checkEligibility({
        courseId: fixture.courseAId,
        studentId: fixture.studentId,
        examGroupId: groupB.id,
      }),
    ).resolves.toMatchObject({ eligible: false, reason: 'GROUP_MISMATCH' });
  });

  it('rejects linking a group from a different course on Enrollment and Exam', async () => {
    const groupB = await groupRepo.create({
      courseId: fixture.courseBId,
      name: 'Other Course Group',
      description: null,
    });

    await expect(
      enrollmentRepo.assignGroup(fixture.courseAId, fixture.studentId, groupB.id),
    ).rejects.toBeInstanceOf(BadRequestDomainException);

    await expect(
      prisma.exam.create({
        data: {
          courseId: fixture.courseAId,
          groupId: groupB.id,
          title: 'Invalid Cross-Course Exam',
          durationMinutes: 30,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });

  it('enforces single group per course, eligibility checks, and RESTRICT deletion', async () => {
    const groupA1 = await groupRepo.create({
      courseId: fixture.courseAId,
      name: 'Section 1',
      description: null,
    });
    const groupA2 = await groupRepo.create({
      courseId: fixture.courseAId,
      name: 'Section 2',
      description: null,
    });

    const assigned = await enrollmentRepo.assignGroup(
      fixture.courseAId,
      fixture.studentId,
      groupA1.id,
    );
    expect(assigned.groupId).toBe(groupA1.id);

    const moved = await enrollmentRepo.assignGroup(
      fixture.courseAId,
      fixture.studentId,
      groupA2.id,
    );
    expect(moved.groupId).toBe(groupA2.id);

    await expect(
      eligibilityService.assertEligible({
        courseId: fixture.courseAId,
        studentId: fixture.studentId,
        examGroupId: groupA1.id,
      }),
    ).rejects.toBeInstanceOf(ForbiddenDomainException);

    await expect(
      eligibilityService.checkEligibility({
        courseId: fixture.courseAId,
        studentId: fixture.studentId,
        examGroupId: null,
      }),
    ).resolves.toMatchObject({ eligible: true, reason: 'ELIGIBLE' });

    await expect(groupRepo.delete(fixture.courseAId, groupA2.id)).rejects.toBeInstanceOf(
      ConflictDomainException,
    );

    const exam = await prisma.exam.create({
      data: {
        courseId: fixture.courseAId,
        groupId: groupA1.id,
        title: 'Group A1 Exam',
        durationMinutes: 20,
      },
    });
    fixture.examIds.push(exam.id);

    await expect(groupRepo.delete(fixture.courseAId, groupA1.id)).rejects.toBeInstanceOf(
      ConflictDomainException,
    );

    await prisma.exam.delete({ where: { id: exam.id } });
    fixture.examIds = fixture.examIds.filter((id) => id !== exam.id);
    await enrollmentRepo.assignGroup(fixture.courseAId, fixture.studentId, null);

    await expect(groupRepo.delete(fixture.courseAId, groupA1.id)).resolves.toBeUndefined();
    await expect(groupRepo.delete(fixture.courseAId, groupA2.id)).resolves.toBeUndefined();
  });

  it('blocks deleting a course with exams or questions via DeleteCourseUseCase', async () => {
    const question = await prisma.question.create({
      data: {
        courseId: fixture.courseAId,
        createdById: fixture.instructorId,
        text: 'Sample question',
        points: 1,
      },
    });
    fixture.questionIds.push(question.id);

    await expect(
      deleteCourseUseCase.execute(fixture.courseAId, fixture.instructorId, UserRole.INSTRUCTOR),
    ).rejects.toBeInstanceOf(ConflictDomainException);

    await prisma.question.delete({ where: { id: question.id } });
    fixture.questionIds = [];

    const exam = await prisma.exam.create({
      data: {
        courseId: fixture.courseAId,
        title: 'Course Exam',
        durationMinutes: 30,
      },
    });
    fixture.examIds.push(exam.id);

    await expect(
      deleteCourseUseCase.execute(fixture.courseAId, fixture.instructorId, UserRole.INSTRUCTOR),
    ).rejects.toBeInstanceOf(ConflictDomainException);

    await prisma.exam.delete({ where: { id: exam.id } });
    fixture.examIds = [];

    await expect(
      deleteCourseUseCase.execute(fixture.courseAId, fixture.instructorId, UserRole.INSTRUCTOR),
    ).resolves.toBeUndefined();
  });

  it('prevents silent cascade deletion when deleting a course concurrently with exam creation', async () => {
    let releaseExamCommit!: () => void;
    const examInserted = new Promise<void>((resolve) => {
      releaseExamCommit = resolve;
    });
    let commitExam!: () => void;
    const readyToCommit = new Promise<void>((resolve) => {
      commitExam = resolve;
    });

    const examTx = prisma.$transaction(async (tx) => {
      const created = await tx.exam.create({
        data: {
          courseId: fixture.courseAId,
          title: 'Concurrent Exam',
          durationMinutes: 30,
        },
      });
      fixture.examIds.push(created.id);
      releaseExamCommit();
      await readyToCommit;
      return created;
    });

    await examInserted;
    const deletePromise = deleteCourseUseCase.execute(
      fixture.courseAId,
      fixture.instructorId,
      UserRole.INSTRUCTOR,
    );

    await new Promise((resolve) => setTimeout(resolve, 100));
    commitExam();

    await examTx;
    await expect(deletePromise).rejects.toBeInstanceOf(ConflictDomainException);

    // Both the course and the newly committed exam must still exist.
    const remainingCourse = await prisma.course.findUnique({ where: { id: fixture.courseAId } });
    const remainingExams = await prisma.exam.count({ where: { courseId: fixture.courseAId } });
    expect(remainingCourse).not.toBeNull();
    expect(remainingExams).toBe(1);
  });

  it('maintains data integrity when racing course deletion against question creation', async () => {
    const [deleteResult, questionResult] = await Promise.allSettled([
      deleteCourseUseCase.execute(fixture.courseAId, fixture.instructorId, UserRole.INSTRUCTOR),
      prisma.question.create({
        data: {
          courseId: fixture.courseAId,
          createdById: fixture.instructorId,
          text: 'Concurrent Question',
          points: 1,
        },
      }),
    ]);

    if (questionResult.status === 'fulfilled') {
      fixture.questionIds.push(questionResult.value.id);
      expect(deleteResult.status).toBe('rejected');
      expect((deleteResult as PromiseRejectedResult).reason).toBeInstanceOf(
        ConflictDomainException,
      );
      const remainingQuestion = await prisma.question.findUnique({
        where: { id: questionResult.value.id },
      });
      expect(remainingQuestion).not.toBeNull();
    } else {
      expect(deleteResult.status).toBe('fulfilled');
      expect(questionResult.reason).toMatchObject({ code: 'P2003' });
      const remainingCourse = await prisma.course.findUnique({ where: { id: fixture.courseAId } });
      expect(remainingCourse).toBeNull();
    }
  });
});
