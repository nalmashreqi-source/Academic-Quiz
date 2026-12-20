import { Course } from '../../domain/entities/course.entity.js';
import { Enrollment } from '../../domain/entities/enrollment.entity.js';
import { User } from '../../domain/entities/user.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { CourseRepository } from '../../domain/interfaces/course.repository.js';
import type { EnrollmentRepository } from '../../domain/interfaces/enrollment.repository.js';
import type { UserRepository } from '../../domain/interfaces/user.repository.js';
import { CreateCourseUseCase } from './create-course.use-case.js';
import { EnrollStudentUseCase } from './enroll-student.use-case.js';
import { GetCourseUseCase } from './get-course.use-case.js';
import { ListCoursesUseCase } from './list-courses.use-case.js';
import { UnenrollStudentUseCase } from './unenroll-student.use-case.js';
import { UpdateCourseUseCase } from './update-course.use-case.js';

function makeCourse(overrides: Partial<ConstructorParameters<typeof Course>[0]> = {}) {
  return new Course({
    id: 10,
    code: 'CS301',
    title: 'Software Engineering II',
    description: 'Clean architecture and testing',
    instructorId: 1,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  });
}

function makeUser(overrides: Partial<ConstructorParameters<typeof User>[0]> = {}) {
  return new User({
    id: 2,
    email: 'student@university.edu',
    fullName: 'Sara Hassan',
    passwordHash: 'salt:hash',
    role: UserRole.STUDENT,
    isActive: true,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  });
}

function makeDeps() {
  const courses: CourseRepository = {
    findById: vi.fn(),
    findByCode: vi.fn(),
    findAll: vi.fn(),
    findByInstructor: vi.fn(),
    findByStudent: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const enrollments: EnrollmentRepository = {
    findByCourseAndStudent: vi.fn(),
    listStudentsByCourse: vi.fn(),
    enroll: vi.fn(),
    unenroll: vi.fn(),
  };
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
  return { courses, enrollments, users };
}

describe('Course & Enrollment use cases (FR-02, FR-03, NFR-04)', () => {
  it('creates a course with normalized uppercase code', async () => {
    const { courses } = makeDeps();
    vi.mocked(courses.findByCode).mockResolvedValue(null);
    vi.mocked(courses.create).mockResolvedValue(makeCourse());

    const useCase = new CreateCourseUseCase(courses);
    await useCase.execute({
      code: ' cs301 ',
      title: ' Software Engineering II ',
      description: '  ',
      instructorId: 1,
    });

    expect(courses.create).toHaveBeenCalledWith({
      code: 'CS301',
      title: 'Software Engineering II',
      description: null,
      instructorId: 1,
    });
  });

  it('rejects duplicate course code', async () => {
    const { courses } = makeDeps();
    vi.mocked(courses.findByCode).mockResolvedValue(makeCourse());

    const useCase = new CreateCourseUseCase(courses);
    await expect(
      useCase.execute({ code: 'cs301', title: 'Duplicate', instructorId: 1 }),
    ).rejects.toBeInstanceOf(ConflictDomainException);
  });

  it('lists courses scoped by role', async () => {
    const { courses } = makeDeps();
    const useCase = new ListCoursesUseCase(courses);

    await useCase.execute(1, UserRole.ADMIN);
    expect(courses.findAll).toHaveBeenCalledOnce();

    await useCase.execute(1, UserRole.INSTRUCTOR);
    expect(courses.findByInstructor).toHaveBeenCalledWith(1);

    await useCase.execute(2, UserRole.STUDENT);
    expect(courses.findByStudent).toHaveBeenCalledWith(2);
  });

  it('allows enrolled student to view course and blocks unenrolled student', async () => {
    const { courses, enrollments } = makeDeps();
    vi.mocked(courses.findById).mockResolvedValue(makeCourse());
    const useCase = new GetCourseUseCase(courses, enrollments);

    vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({ id: 5, courseId: 10, studentId: 2, enrolledAt: new Date() }),
    );
    await expect(useCase.execute(10, 2, UserRole.STUDENT)).resolves.toMatchObject({ id: 10 });

    vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(null);
    await expect(useCase.execute(10, 3, UserRole.STUDENT)).rejects.toBeInstanceOf(
      ForbiddenDomainException,
    );
  });

  it('blocks non-owner instructor from updating a course', async () => {
    const { courses } = makeDeps();
    vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
    const useCase = new UpdateCourseUseCase(courses);

    await expect(
      useCase.execute({ courseId: 10, userId: 99, role: UserRole.INSTRUCTOR, title: 'Hijack' }),
    ).rejects.toBeInstanceOf(ForbiddenDomainException);
  });

  it('enrolls an existing student account and rejects duplicate enrollment', async () => {
    const { courses, users, enrollments } = makeDeps();
    vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
    vi.mocked(users.findByEmail).mockResolvedValue(makeUser());
    const useCase = new EnrollStudentUseCase(courses, users, enrollments);

    vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(null);
    vi.mocked(enrollments.enroll).mockResolvedValue(
      new Enrollment({ id: 5, courseId: 10, studentId: 2, enrolledAt: new Date() }),
    );

    const enrolled = await useCase.execute({
      courseId: 10,
      studentEmail: ' Student@University.edu ',
      actorId: 1,
      actorRole: UserRole.INSTRUCTOR,
    });
    expect(enrolled.studentId).toBe(2);

    vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({ id: 5, courseId: 10, studentId: 2, enrolledAt: new Date() }),
    );
    await expect(
      useCase.execute({
        courseId: 10,
        studentEmail: 'student@university.edu',
        actorId: 1,
        actorRole: UserRole.INSTRUCTOR,
      }),
    ).rejects.toBeInstanceOf(ConflictDomainException);
  });

  it('rejects enrolling non-student accounts', async () => {
    const { courses, users, enrollments } = makeDeps();
    vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
    vi.mocked(users.findByEmail).mockResolvedValue(makeUser({ role: UserRole.INSTRUCTOR }));

    const useCase = new EnrollStudentUseCase(courses, users, enrollments);
    await expect(
      useCase.execute({
        courseId: 10,
        studentEmail: 'other@university.edu',
        actorId: 1,
        actorRole: UserRole.INSTRUCTOR,
      }),
    ).rejects.toBeInstanceOf(BadRequestDomainException);
  });

  it('rejects unenrolling a student who is not enrolled', async () => {
    const { courses, enrollments } = makeDeps();
    vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
    vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(null);

    const useCase = new UnenrollStudentUseCase(courses, enrollments);
    await expect(useCase.execute(10, 2, 1, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
      NotFoundDomainException,
    );
  });
});
