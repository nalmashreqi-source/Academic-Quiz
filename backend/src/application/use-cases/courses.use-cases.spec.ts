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
import { DeleteCourseUseCase } from './delete-course.use-case.js';
import { EnrollStudentUseCase } from './enroll-student.use-case.js';
import { GetCourseUseCase } from './get-course.use-case.js';
import { ListCourseStudentsUseCase } from './list-course-students.use-case.js';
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
    countAssessmentDependencies: vi
      .fn()
      .mockResolvedValue({ examsCount: 0, questionsCount: 0, attemptsCount: 0 }),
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
  describe('CreateCourseUseCase', () => {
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

    it('rejects empty or whitespace-only code and title', async () => {
      const { courses } = makeDeps();
      const useCase = new CreateCourseUseCase(courses);

      await expect(
        useCase.execute({ code: '   ', title: 'Valid Title', instructorId: 1 }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);

      await expect(
        useCase.execute({ code: 'CS301', title: '   ', instructorId: 1 }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);

      expect(courses.create).not.toHaveBeenCalled();
    });
  });

  describe('ListCoursesUseCase', () => {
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
  });

  describe('GetCourseUseCase', () => {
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

    it('allows admin and owner instructor, blocks non-owner instructor, and returns 404 when missing', async () => {
      const { courses, enrollments } = makeDeps();
      const useCase = new GetCourseUseCase(courses, enrollments);

      vi.mocked(courses.findById).mockResolvedValue(null);
      await expect(useCase.execute(999, 1, UserRole.ADMIN)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );

      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      await expect(useCase.execute(10, 1, UserRole.INSTRUCTOR)).resolves.toMatchObject({ id: 10 });
      await expect(useCase.execute(10, 99, UserRole.ADMIN)).resolves.toMatchObject({ id: 10 });
      await expect(useCase.execute(10, 99, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
    });
  });

  describe('UpdateCourseUseCase', () => {
    it('blocks non-owner instructor and students from updating a course', async () => {
      const { courses } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      const useCase = new UpdateCourseUseCase(courses);

      await expect(
        useCase.execute({ courseId: 10, userId: 99, role: UserRole.INSTRUCTOR, title: 'Hijack' }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);

      await expect(
        useCase.execute({ courseId: 10, userId: 2, role: UserRole.STUDENT, title: 'Hijack' }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);
    });

    it('throws NotFound when updating a nonexistent course', async () => {
      const { courses } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(null);
      const useCase = new UpdateCourseUseCase(courses);

      await expect(
        useCase.execute({ courseId: 999, userId: 1, role: UserRole.ADMIN, title: 'New' }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
    });

    it('updates course fields, clears description with null, and normalizes code for owner and admin', async () => {
      const { courses } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1, code: 'CS301' }));
      vi.mocked(courses.findByCode).mockResolvedValue(null);
      vi.mocked(courses.update).mockResolvedValue(
        makeCourse({ code: 'CS302', title: 'Updated SE', description: null }),
      );
      const useCase = new UpdateCourseUseCase(courses);

      await useCase.execute({
        courseId: 10,
        userId: 1,
        role: UserRole.INSTRUCTOR,
        code: ' cs302 ',
        title: ' Updated SE ',
        description: null,
      });

      expect(courses.update).toHaveBeenCalledWith(10, {
        code: 'CS302',
        title: 'Updated SE',
        description: null,
      });

      await useCase.execute({
        courseId: 10,
        userId: 99,
        role: UserRole.ADMIN,
        code: ' cs301 ',
      });
      // Keeping the existing code should not trigger a duplicate lookup.
      expect(courses.findByCode).toHaveBeenCalledTimes(1);
    });

    it('rejects renaming to a duplicate code and rejects empty code or title', async () => {
      const { courses } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1, code: 'CS301' }));
      vi.mocked(courses.findByCode).mockResolvedValue(makeCourse({ id: 20, code: 'SE202' }));
      const useCase = new UpdateCourseUseCase(courses);

      await expect(
        useCase.execute({
          courseId: 10,
          userId: 1,
          role: UserRole.INSTRUCTOR,
          code: 'se202',
        }),
      ).rejects.toBeInstanceOf(ConflictDomainException);

      await expect(
        useCase.execute({ courseId: 10, userId: 1, role: UserRole.INSTRUCTOR, code: '   ' }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);

      await expect(
        useCase.execute({ courseId: 10, userId: 1, role: UserRole.INSTRUCTOR, title: '  ' }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
    });
  });

  describe('DeleteCourseUseCase', () => {
    it('deletes a course for owner instructor and admin', async () => {
      const { courses } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      const useCase = new DeleteCourseUseCase(courses);

      await useCase.execute(10, 1, UserRole.INSTRUCTOR);
      await useCase.execute(10, 99, UserRole.ADMIN);

      expect(courses.delete).toHaveBeenCalledTimes(2);
      expect(courses.delete).toHaveBeenCalledWith(10);
    });

    it('rejects deleting a missing course or by non-owner instructor/student', async () => {
      const { courses } = makeDeps();
      const useCase = new DeleteCourseUseCase(courses);

      vi.mocked(courses.findById).mockResolvedValue(null);
      await expect(useCase.execute(999, 1, UserRole.ADMIN)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );

      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      await expect(useCase.execute(10, 99, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
      await expect(useCase.execute(10, 2, UserRole.STUDENT)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
      expect(courses.delete).not.toHaveBeenCalled();
    });

    it('blocks deleting a course that has linked exams, questions, or attempts', async () => {
      const { courses } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      const useCase = new DeleteCourseUseCase(courses);

      vi.mocked(courses.countAssessmentDependencies).mockResolvedValue({
        examsCount: 1,
        questionsCount: 0,
        attemptsCount: 0,
      });
      await expect(useCase.execute(10, 1, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ConflictDomainException,
      );

      vi.mocked(courses.countAssessmentDependencies).mockResolvedValue({
        examsCount: 0,
        questionsCount: 3,
        attemptsCount: 0,
      });
      await expect(useCase.execute(10, 1, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ConflictDomainException,
      );

      vi.mocked(courses.countAssessmentDependencies).mockResolvedValue({
        examsCount: 0,
        questionsCount: 0,
        attemptsCount: 2,
      });
      await expect(useCase.execute(10, 99, UserRole.ADMIN)).rejects.toBeInstanceOf(
        ConflictDomainException,
      );
      expect(courses.delete).not.toHaveBeenCalled();
    });
  });

  describe('ListCourseStudentsUseCase', () => {
    it('lists enrolled students for owner instructor and admin', async () => {
      const { courses, enrollments } = makeDeps();
      const expected = [
        {
          enrollmentId: 5,
          studentId: 2,
          fullName: 'Sara Hassan',
          email: 'student@university.edu',
          enrolledAt: new Date('2026-12-01T00:00:00Z'),
        },
      ];
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(enrollments.listStudentsByCourse).mockResolvedValue(expected);

      const useCase = new ListCourseStudentsUseCase(courses, enrollments);
      await expect(useCase.execute(10, 1, UserRole.INSTRUCTOR)).resolves.toEqual(expected);
      await expect(useCase.execute(10, 99, UserRole.ADMIN)).resolves.toEqual(expected);
    });

    it('rejects missing course and unauthorized actors', async () => {
      const { courses, enrollments } = makeDeps();
      const useCase = new ListCourseStudentsUseCase(courses, enrollments);

      vi.mocked(courses.findById).mockResolvedValue(null);
      await expect(useCase.execute(999, 1, UserRole.ADMIN)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );

      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      await expect(useCase.execute(10, 99, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
      await expect(useCase.execute(10, 2, UserRole.STUDENT)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
      expect(enrollments.listStudentsByCourse).not.toHaveBeenCalled();
    });
  });

  describe('EnrollStudentUseCase', () => {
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
      expect(users.findByEmail).toHaveBeenCalledWith('student@university.edu');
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

    it('rejects enrolling non-student and inactive student accounts', async () => {
      const { courses, users, enrollments } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      const useCase = new EnrollStudentUseCase(courses, users, enrollments);

      vi.mocked(users.findByEmail).mockResolvedValue(makeUser({ role: UserRole.INSTRUCTOR }));
      await expect(
        useCase.execute({
          courseId: 10,
          studentEmail: 'other@university.edu',
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);

      vi.mocked(users.findByEmail).mockResolvedValue(makeUser({ isActive: false }));
      await expect(
        useCase.execute({
          courseId: 10,
          studentEmail: 'inactive@university.edu',
          actorId: 99,
          actorRole: UserRole.ADMIN,
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
    });

    it('rejects missing course, unauthorized actor, and unknown email', async () => {
      const { courses, users, enrollments } = makeDeps();
      const useCase = new EnrollStudentUseCase(courses, users, enrollments);

      vi.mocked(courses.findById).mockResolvedValue(null);
      await expect(
        useCase.execute({
          courseId: 999,
          studentEmail: 'student@university.edu',
          actorId: 1,
          actorRole: UserRole.ADMIN,
        }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);

      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      await expect(
        useCase.execute({
          courseId: 10,
          studentEmail: 'student@university.edu',
          actorId: 99,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);
      await expect(
        useCase.execute({
          courseId: 10,
          studentEmail: 'student@university.edu',
          actorId: 2,
          actorRole: UserRole.STUDENT,
        }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);

      vi.mocked(users.findByEmail).mockResolvedValue(null);
      await expect(
        useCase.execute({
          courseId: 10,
          studentEmail: 'missing@university.edu',
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
    });
  });

  describe('UnenrollStudentUseCase', () => {
    it('unenrolls an enrolled student for owner instructor and admin', async () => {
      const { courses, enrollments } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, enrolledAt: new Date() }),
      );
      const useCase = new UnenrollStudentUseCase(courses, enrollments);

      await useCase.execute(10, 2, 1, UserRole.INSTRUCTOR);
      await useCase.execute(10, 2, 99, UserRole.ADMIN);

      expect(enrollments.unenroll).toHaveBeenCalledTimes(2);
      expect(enrollments.unenroll).toHaveBeenCalledWith(10, 2);
    });

    it('rejects unenrolling when student is not enrolled, course is missing, or actor is unauthorized', async () => {
      const { courses, enrollments } = makeDeps();
      const useCase = new UnenrollStudentUseCase(courses, enrollments);

      vi.mocked(courses.findById).mockResolvedValue(null);
      await expect(useCase.execute(999, 2, 1, UserRole.ADMIN)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );

      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      await expect(useCase.execute(10, 2, 99, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
      await expect(useCase.execute(10, 2, 2, UserRole.STUDENT)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );

      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(null);
      await expect(useCase.execute(10, 2, 1, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(enrollments.unenroll).not.toHaveBeenCalled();
    });
  });
});
