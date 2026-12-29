import { Course } from '../../domain/entities/course.entity.js';
import { Enrollment } from '../../domain/entities/enrollment.entity.js';
import { Group } from '../../domain/entities/group.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { CourseRepository } from '../../domain/interfaces/course.repository.js';
import type { EnrollmentRepository } from '../../domain/interfaces/enrollment.repository.js';
import type { GroupRepository } from '../../domain/interfaces/group.repository.js';
import { ExamEligibilityService } from '../services/exam-eligibility.service.js';
import { AssignStudentGroupUseCase } from './assign-student-group.use-case.js';
import { CreateGroupUseCase } from './create-group.use-case.js';
import { DeleteGroupUseCase } from './delete-group.use-case.js';
import { ListCourseGroupsUseCase } from './list-course-groups.use-case.js';
import { UpdateGroupUseCase } from './update-group.use-case.js';

function makeCourse(overrides: Partial<ConstructorParameters<typeof Course>[0]> = {}) {
  return new Course({
    id: 10,
    code: 'CS301',
    title: 'Software Engineering II',
    description: null,
    instructorId: 1,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  });
}

function makeGroup(overrides: Partial<ConstructorParameters<typeof Group>[0]> = {}) {
  return new Group({
    id: 100,
    courseId: 10,
    name: 'Group A',
    description: 'Morning section',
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
    countAssessmentDependencies: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteIfNoAssessments: vi.fn(),
};
  const groups: GroupRepository = {
    findById: vi.fn(),
    findByCourseAndId: vi.fn(),
    findByCourseAndName: vi.fn(),
    listByCourse: vi.fn(),
    countDependencies: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const enrollments: EnrollmentRepository = {
    findByCourseAndStudent: vi.fn(),
    listStudentsByCourse: vi.fn(),
    enroll: vi.fn(),
    assignGroup: vi.fn(),
    unenroll: vi.fn(),
  };
  return { courses, groups, enrollments };
}

describe('Group use cases & ExamEligibilityService', () => {
  describe('CreateGroupUseCase', () => {
    it('creates a trimmed group for owner instructor and admin', async () => {
      const { courses, groups } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(groups.findByCourseAndName).mockResolvedValue(null);
      vi.mocked(groups.create).mockResolvedValue(makeGroup());

      const useCase = new CreateGroupUseCase(courses, groups);
      await useCase.execute({
        courseId: 10,
        name: '  Group A  ',
        description: '  ',
        actorId: 1,
        actorRole: UserRole.INSTRUCTOR,
      });

      expect(groups.create).toHaveBeenCalledWith({
        courseId: 10,
        name: 'Group A',
        description: null,
      });

      await useCase.execute({
        courseId: 10,
        name: 'Group B',
        actorId: 99,
        actorRole: UserRole.ADMIN,
      });
      expect(groups.create).toHaveBeenCalledTimes(2);
    });

    it('rejects duplicate name, blank name, missing course, and unauthorized actors', async () => {
      const { courses, groups } = makeDeps();
      const useCase = new CreateGroupUseCase(courses, groups);

      await expect(
        useCase.execute({
          courseId: 10,
          name: '   ',
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);

      vi.mocked(courses.findById).mockResolvedValue(null);
      await expect(
        useCase.execute({
          courseId: 999,
          name: 'Group A',
          actorId: 1,
          actorRole: UserRole.ADMIN,
        }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);

      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      await expect(
        useCase.execute({
          courseId: 10,
          name: 'Group A',
          actorId: 99,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);
      await expect(
        useCase.execute({
          courseId: 10,
          name: 'Group A',
          actorId: 2,
          actorRole: UserRole.STUDENT,
        }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);

      vi.mocked(groups.findByCourseAndName).mockResolvedValue(makeGroup());
      await expect(
        useCase.execute({
          courseId: 10,
          name: 'group a',
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(ConflictDomainException);
    });
  });

  describe('ListCourseGroupsUseCase', () => {
    it('lists groups for owner instructor and admin, rejects unauthorized actors', async () => {
      const { courses, groups } = makeDeps();
      const useCase = new ListCourseGroupsUseCase(courses, groups);

      vi.mocked(courses.findById).mockResolvedValue(null);
      await expect(useCase.execute(999, 1, UserRole.ADMIN)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );

      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(groups.listByCourse).mockResolvedValue([]);
      await expect(useCase.execute(10, 1, UserRole.INSTRUCTOR)).resolves.toEqual([]);
      await expect(useCase.execute(10, 99, UserRole.ADMIN)).resolves.toEqual([]);
      await expect(useCase.execute(10, 99, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
      await expect(useCase.execute(10, 2, UserRole.STUDENT)).rejects.toBeInstanceOf(
        ForbiddenDomainException,
      );
    });
  });

  describe('UpdateGroupUseCase', () => {
    it('updates name, clears description with null, and skips conflict check for same name case variant', async () => {
      const { courses, groups } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(groups.findByCourseAndId).mockResolvedValue(makeGroup({ name: 'Group A' }));
      vi.mocked(groups.findByCourseAndName).mockResolvedValue(null);
      vi.mocked(groups.update).mockResolvedValue(makeGroup({ name: 'Group Z', description: null }));

      const useCase = new UpdateGroupUseCase(courses, groups);
      await useCase.execute({
        courseId: 10,
        groupId: 100,
        name: ' Group Z ',
        description: null,
        actorId: 1,
        actorRole: UserRole.INSTRUCTOR,
      });

      expect(groups.update).toHaveBeenCalledWith(10, 100, {
        name: 'Group Z',
        description: null,
      });

      await useCase.execute({
        courseId: 10,
        groupId: 100,
        name: 'group a',
        actorId: 1,
        actorRole: UserRole.INSTRUCTOR,
      });
      expect(groups.findByCourseAndName).toHaveBeenCalledTimes(1);
    });

    it('rejects duplicate name, blank name, cross-course/missing group, and unauthorized actors', async () => {
      const { courses, groups } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      const useCase = new UpdateGroupUseCase(courses, groups);

      await expect(
        useCase.execute({
          courseId: 10,
          groupId: 100,
          name: 'New',
          actorId: 99,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);

      vi.mocked(groups.findByCourseAndId).mockResolvedValue(null);
      await expect(
        useCase.execute({
          courseId: 10,
          groupId: 100,
          name: 'New',
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);

      vi.mocked(groups.findByCourseAndId).mockResolvedValue(makeGroup({ id: 100, name: 'Group A' }));
      await expect(
        useCase.execute({
          courseId: 10,
          groupId: 100,
          name: '   ',
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);

      vi.mocked(groups.findByCourseAndName).mockResolvedValue(
        makeGroup({ id: 101, name: 'Group B' }),
      );
      await expect(
        useCase.execute({
          courseId: 10,
          groupId: 100,
          name: 'Group B',
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(ConflictDomainException);
    });
  });

  describe('DeleteGroupUseCase', () => {
    it('deletes an empty group for owner and admin', async () => {
      const { courses, groups } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(groups.findByCourseAndId).mockResolvedValue(makeGroup());
      vi.mocked(groups.countDependencies).mockResolvedValue({ studentsCount: 0, examsCount: 0 });

      const useCase = new DeleteGroupUseCase(courses, groups);
      await useCase.execute(10, 100, 1, UserRole.INSTRUCTOR);
      await useCase.execute(10, 100, 99, UserRole.ADMIN);

      expect(groups.delete).toHaveBeenCalledTimes(2);
      expect(groups.delete).toHaveBeenCalledWith(10, 100);
    });

    it('blocks deleting a group linked to students or exams', async () => {
      const { courses, groups } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(groups.findByCourseAndId).mockResolvedValue(makeGroup());

      const useCase = new DeleteGroupUseCase(courses, groups);

      vi.mocked(groups.countDependencies).mockResolvedValue({ studentsCount: 2, examsCount: 0 });
      await expect(useCase.execute(10, 100, 1, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ConflictDomainException,
      );

      vi.mocked(groups.countDependencies).mockResolvedValue({ studentsCount: 0, examsCount: 1 });
      await expect(useCase.execute(10, 100, 1, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(
        ConflictDomainException,
      );
      expect(groups.delete).not.toHaveBeenCalled();
    });
  });

  describe('AssignStudentGroupUseCase', () => {
    it('assigns, moves, and unassigns an enrolled student', async () => {
      const { courses, groups, enrollments } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, groupId: null, enrolledAt: new Date() }),
      );
      vi.mocked(groups.findById).mockResolvedValue(
        makeGroup({ id: 100, courseId: 10, name: 'Group A' }),
      );
      vi.mocked(enrollments.assignGroup).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, groupId: 100, enrolledAt: new Date() }),
      );

      const useCase = new AssignStudentGroupUseCase(courses, groups, enrollments);
      const assigned = await useCase.execute({
        courseId: 10,
        studentId: 2,
        groupId: 100,
        actorId: 1,
        actorRole: UserRole.INSTRUCTOR,
      });
      expect(assigned).toMatchObject({ groupId: 100, groupName: 'Group A' });

      vi.mocked(enrollments.assignGroup).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, groupId: null, enrolledAt: new Date() }),
      );
      const unassigned = await useCase.execute({
        courseId: 10,
        studentId: 2,
        groupId: null,
        actorId: 99,
        actorRole: UserRole.ADMIN,
      });
      expect(unassigned).toMatchObject({ groupId: null, groupName: null });
    });

    it('rejects cross-course groups, missing group, unenrolled student, and unauthorized actors', async () => {
      const { courses, groups, enrollments } = makeDeps();
      vi.mocked(courses.findById).mockResolvedValue(makeCourse({ instructorId: 1 }));
      const useCase = new AssignStudentGroupUseCase(courses, groups, enrollments);

      await expect(
        useCase.execute({
          courseId: 10,
          studentId: 2,
          groupId: 100,
          actorId: 99,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);

      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(null);
      await expect(
        useCase.execute({
          courseId: 10,
          studentId: 2,
          groupId: 100,
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);

      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, groupId: null, enrolledAt: new Date() }),
      );
      vi.mocked(groups.findById).mockResolvedValue(null);
      await expect(
        useCase.execute({
          courseId: 10,
          studentId: 2,
          groupId: 404,
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);

      vi.mocked(groups.findById).mockResolvedValue(makeGroup({ id: 200, courseId: 20 }));
      await expect(
        useCase.execute({
          courseId: 10,
          studentId: 2,
          groupId: 200,
          actorId: 1,
          actorRole: UserRole.INSTRUCTOR,
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
    });
  });

  describe('ExamEligibilityService', () => {
    it('allows enrolled students for course-wide exams and rejects unenrolled students', async () => {
      const { groups, enrollments } = makeDeps();
      const service = new ExamEligibilityService(enrollments, groups);

      const enrollment = new Enrollment({
        id: 5,
        courseId: 10,
        studentId: 2,
        groupId: null,
        enrolledAt: new Date(),
      });
      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(enrollment);

      await expect(
        service.checkEligibility({ courseId: 10, studentId: 2, examGroupId: null }),
      ).resolves.toMatchObject({ eligible: true, reason: 'ELIGIBLE', enrollmentId: 5 });

      await expect(
        service.assertEligible({ courseId: 10, studentId: 2, examGroupId: null }),
      ).resolves.toBe(enrollment);

      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(null);
      await expect(
        service.checkEligibility({ courseId: 10, studentId: 3, examGroupId: null }),
      ).resolves.toMatchObject({ eligible: false, reason: 'NOT_ENROLLED' });

      await expect(
        service.assertEligible({ courseId: 10, studentId: 3, examGroupId: null }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);
    });

    it('enforces group matching and fails closed for cross-course exam groups', async () => {
      const { groups, enrollments } = makeDeps();
      const service = new ExamEligibilityService(enrollments, groups);

      vi.mocked(groups.findByCourseAndId).mockResolvedValue(null);
      await expect(
        service.checkEligibility({ courseId: 10, studentId: 2, examGroupId: 999 }),
      ).resolves.toMatchObject({ eligible: false, reason: 'GROUP_MISMATCH' });

      await expect(
        service.checkEligibility({ courseId: 10, studentId: 2, examGroupId: 0 }),
      ).resolves.toMatchObject({ eligible: false, reason: 'GROUP_MISMATCH' });

      await expect(
        service.checkEligibility({ courseId: 10, studentId: 2, examGroupId: -3 }),
      ).resolves.toMatchObject({ eligible: false, reason: 'GROUP_MISMATCH' });
      expect(groups.findByCourseAndId).toHaveBeenCalledTimes(1);

      vi.mocked(groups.findByCourseAndId).mockResolvedValue(makeGroup({ id: 100, courseId: 10 }));
      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, groupId: 101, enrolledAt: new Date() }),
      );
      await expect(
        service.checkEligibility({ courseId: 10, studentId: 2, examGroupId: 100 }),
      ).resolves.toMatchObject({ eligible: false, reason: 'WRONG_GROUP', studentGroupId: 101 });

      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, groupId: null, enrolledAt: new Date() }),
      );
      await expect(
        service.assertEligible({ courseId: 10, studentId: 2, examGroupId: 100 }),
      ).rejects.toBeInstanceOf(ForbiddenDomainException);

      vi.mocked(enrollments.findByCourseAndStudent).mockResolvedValue(
        new Enrollment({ id: 5, courseId: 10, studentId: 2, groupId: 100, enrolledAt: new Date() }),
      );
      await expect(
        service.checkEligibility({ courseId: 10, studentId: 2, examGroupId: 100 }),
      ).resolves.toMatchObject({ eligible: true, reason: 'ELIGIBLE', studentGroupId: 100 });
    });
  });
});
