import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt, AttemptStatus, ExamStatus } from '../../domain/entities/attempt.entity.js';
import { Enrollment } from '../../domain/entities/enrollment.entity.js';
import { Group } from '../../domain/entities/group.entity.js';
import {
  BadRequestDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type {
  AttemptRepository,
  ExamAccessRecord,
} from '../../domain/interfaces/attempt.repository.js';
import type { EnrollmentRepository } from '../../domain/interfaces/enrollment.repository.js';
import type { GroupRepository } from '../../domain/interfaces/group.repository.js';
import { ExamEligibilityService } from '../services/exam-eligibility.service.js';
import { JoinExamUseCase } from './join-exam.use-case.js';
import { ListAvailableExamsUseCase } from './list-available-exams.use-case.js';

describe('Join Exam & Available Exams Use Cases (FR-08, FR-09, FR-10)', () => {
  let attemptRepository: AttemptRepository;
  let enrollmentRepository: EnrollmentRepository;
  let groupRepository: GroupRepository;
  let eligibilityService: ExamEligibilityService;
  let joinExamUseCase: JoinExamUseCase;
  let listAvailableExamsUseCase: ListAvailableExamsUseCase;

  const baseExam: ExamAccessRecord = {
    id: 10,
    courseId: 100,
    groupId: null,
    courseCode: 'CS301',
    courseTitle: 'Software Engineering II',
    instructorId: 5,
    title: 'Midterm Exam',
    description: 'Read all instructions carefully before starting.',
    code: 'CS301-MID',
    durationMinutes: 45,
    totalPoints: 30,
    questionCount: 15,
    status: ExamStatus.PUBLISHED,
    startsAt: new Date(Date.now() - 10 * 60 * 1000),
    endsAt: new Date(Date.now() + 60 * 60 * 1000),
    maxAttempts: 2,
    showResultsImmediately: false,
  };

  beforeEach(() => {
    attemptRepository = {
      findCandidateExamsForStudent: vi.fn(),
      findExamByCode: vi.fn(),
      findExamById: vi.fn(),
      countStudentAttempts: vi.fn().mockResolvedValue(0),
      findActiveAttempt: vi.fn().mockResolvedValue(null),
      findAttemptById: vi.fn(),
      createOrResumeAttemptAtomic: vi.fn(),
      getAttemptSession: vi.fn(),
      isQuestionInExam: vi.fn(),
      isChoiceInQuestion: vi.fn(),
      upsertAnswer: vi.fn(),
      submitAndGradeAttempt: vi.fn(),
      listExamAttemptsForMonitoring: vi.fn(),
    };

    enrollmentRepository = {
      findByCourseAndStudent: vi.fn(),
      listStudentsByCourse: vi.fn(),
      enroll: vi.fn(),
      unenroll: vi.fn(),
      assignGroup: vi.fn(),
    };

    groupRepository = {
      findById: vi.fn(),
      findByCourseAndId: vi.fn(),
      findByCourseAndName: vi.fn(),
      listByCourse: vi.fn(),
      countDependencies: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    eligibilityService = new ExamEligibilityService(enrollmentRepository, groupRepository);
    joinExamUseCase = new JoinExamUseCase(attemptRepository, eligibilityService);
    listAvailableExamsUseCase = new ListAvailableExamsUseCase(
      attemptRepository,
      eligibilityService,
    );
  });

  it('allows an enrolled student to join a general published exam by code and shows instructions without starting timer', async () => {
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue(baseExam);
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({
        id: 1,
        courseId: 100,
        studentId: 20,
        groupId: null,
        enrolledAt: new Date(),
      }),
    );

    const result = await joinExamUseCase.execute({ studentId: 20, code: 'CS301-MID' });

    expect(result.id).toBe(10);
    expect(result.title).toBe('Midterm Exam');
    expect(result.description).toBe('Read all instructions carefully before starting.');
    expect(result.durationMinutes).toBe(45);
    expect(result.totalPoints).toBe(30);
    expect(result.canStart).toBe(true);
    expect(result.activeAttemptId).toBeNull();
    expect(attemptRepository.createOrResumeAttemptAtomic).not.toHaveBeenCalled();
    expect('questions' in result).toBe(false);
  });

  it('allows a student in Group A to join an exam restricted to Group A', async () => {
    const groupAExam: ExamAccessRecord = { ...baseExam, groupId: 7 };
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue(groupAExam);
    vi.mocked(groupRepository.findByCourseAndId).mockResolvedValue(
      new Group({
        id: 7,
        courseId: 100,
        name: 'Group A',
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({
        id: 1,
        courseId: 100,
        studentId: 20,
        groupId: 7,
        enrolledAt: new Date(),
      }),
    );

    const result = await joinExamUseCase.execute({ studentId: 20, code: 'CS301-MID' });

    expect(result.canStart).toBe(true);
    expect(result.id).toBe(10);
  });

  it('rejects a student in Group B from joining an exam restricted to Group A', async () => {
    const groupAExam: ExamAccessRecord = { ...baseExam, groupId: 7 };
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue(groupAExam);
    vi.mocked(groupRepository.findByCourseAndId).mockResolvedValue(
      new Group({
        id: 7,
        courseId: 100,
        name: 'Group A',
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({
        id: 2,
        courseId: 100,
        studentId: 21,
        groupId: 8,
        enrolledAt: new Date(),
      }),
    );

    await expect(joinExamUseCase.execute({ studentId: 21, code: 'CS301-MID' })).rejects.toThrow(
      ForbiddenDomainException,
    );
  });

  it('rejects an enrolled student with no group from joining a group-restricted exam', async () => {
    const groupAExam: ExamAccessRecord = { ...baseExam, groupId: 7 };
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue(groupAExam);
    vi.mocked(groupRepository.findByCourseAndId).mockResolvedValue(
      new Group({
        id: 7,
        courseId: 100,
        name: 'Group A',
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({
        id: 3,
        courseId: 100,
        studentId: 22,
        groupId: null,
        enrolledAt: new Date(),
      }),
    );

    await expect(joinExamUseCase.execute({ studentId: 22, code: 'CS301-MID' })).rejects.toThrow(
      ForbiddenDomainException,
    );
  });

  it('rejects a student who is not enrolled in the course', async () => {
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue(baseExam);
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(null);

    await expect(joinExamUseCase.execute({ studentId: 99, code: 'CS301-MID' })).rejects.toThrow(
      ForbiddenDomainException,
    );
  });

  it('rejects an invalid or non-existent exam code', async () => {
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue(null);

    await expect(joinExamUseCase.execute({ studentId: 20, code: 'INVALID' })).rejects.toThrow(
      NotFoundDomainException,
    );
  });

  it('rejects when neither code nor examId is provided', async () => {
    await expect(joinExamUseCase.execute({ studentId: 20 })).rejects.toThrow(
      BadRequestDomainException,
    );
  });

  it('rejects an unpublished exam', async () => {
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue({
      ...baseExam,
      status: ExamStatus.DRAFT,
    });
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({
        id: 1,
        courseId: 100,
        studentId: 20,
        groupId: null,
        enrolledAt: new Date(),
      }),
    );

    await expect(joinExamUseCase.execute({ studentId: 20, code: 'CS301-MID' })).rejects.toThrow(
      ForbiddenDomainException,
    );
  });

  it('marks exam as unavailable when current time is outside the exam window', async () => {
    vi.mocked(attemptRepository.findExamByCode).mockResolvedValue({
      ...baseExam,
      endsAt: new Date(Date.now() - 1000),
    });
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({
        id: 1,
        courseId: 100,
        studentId: 20,
        groupId: null,
        enrolledAt: new Date(),
      }),
    );

    const expiredWindow = await joinExamUseCase.execute({ studentId: 20, code: 'CS301-MID' });
    expect(expiredWindow.canStart).toBe(false);
    expect(expiredWindow.unavailableReason).toBe('Exam time window has ended');
  });

  it('filters available exams list using ExamEligibilityService group rules', async () => {
    const generalExam: ExamAccessRecord = { ...baseExam, id: 10, groupId: null };
    const groupAExam: ExamAccessRecord = { ...baseExam, id: 11, groupId: 7 };
    const groupBExam: ExamAccessRecord = { ...baseExam, id: 12, groupId: 8 };

    vi.mocked(attemptRepository.findCandidateExamsForStudent).mockResolvedValue([
      generalExam,
      groupAExam,
      groupBExam,
    ]);
    vi.mocked(groupRepository.findByCourseAndId).mockImplementation(async (_courseId, groupId) => {
      return new Group({
        id: groupId,
        courseId: 100,
        name: `Group ${groupId}`,
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });
    vi.mocked(enrollmentRepository.findByCourseAndStudent).mockResolvedValue(
      new Enrollment({
        id: 1,
        courseId: 100,
        studentId: 20,
        groupId: 7,
        enrolledAt: new Date(),
      }),
    );
    vi.mocked(attemptRepository.findActiveAttempt).mockResolvedValue(
      new Attempt({
        id: 500,
        examId: 10,
        studentId: 20,
        status: AttemptStatus.IN_PROGRESS,
        startedAt: new Date(),
        expiresAt: new Date(Date.now() + 20 * 60 * 1000),
        submittedAt: null,
      }),
    );

    const list = await listAvailableExamsUseCase.execute(20);

    expect(list.map((e) => e.id)).toEqual([10, 11]);
    expect(list[0].activeAttemptId).toBe(500);
  });
});
