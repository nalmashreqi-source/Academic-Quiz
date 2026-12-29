import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Attempt,
  AttemptStatus,
  ExamStatus,
  type AttemptSessionView,
} from '../../domain/entities/attempt.entity.js';
import { Enrollment } from '../../domain/entities/enrollment.entity.js';
import {
  ConflictDomainException,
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
import { GetAttemptSessionUseCase } from './get-attempt-session.use-case.js';
import { StartAttemptUseCase } from './start-attempt.use-case.js';

describe('Start Attempt & Session Restoration Use Cases (FR-11, FR-12)', () => {
  let attemptRepository: AttemptRepository;
  let enrollmentRepository: EnrollmentRepository;
  let groupRepository: GroupRepository;
  let eligibilityService: ExamEligibilityService;
  let startAttemptUseCase: StartAttemptUseCase;
  let getAttemptSessionUseCase: GetAttemptSessionUseCase;

  const baseExam: ExamAccessRecord = {
    id: 10,
    courseId: 100,
    groupId: null,
    courseCode: 'CS301',
    courseTitle: 'Software Engineering II',
    instructorId: 5,
    title: 'Midterm Exam',
    description: 'Instructions',
    code: 'CS301-MID',
    durationMinutes: 30,
    totalPoints: 20,
    questionCount: 2,
    status: ExamStatus.PUBLISHED,
    startsAt: new Date(Date.now() - 5 * 60 * 1000),
    endsAt: new Date(Date.now() + 90 * 60 * 1000),
    maxAttempts: 1,
    showResultsImmediately: false,
  };

  const makeSession = (attempt: Attempt): AttemptSessionView => ({
    attempt,
    examTitle: 'Midterm Exam',
    courseTitle: 'Software Engineering II',
    durationMinutes: 30,
    totalPoints: 20,
    serverNow: new Date(),
    remainingSeconds: 1800,
    questions: [
      {
        questionId: 101,
        position: 1,
        points: 10,
        text: 'What is Clean Architecture?',
        choices: [
          { id: 1001, text: 'Layered separation of concerns', position: 1 },
          { id: 1002, text: 'A CSS framework', position: 2 },
        ],
        selectedChoiceId: null,
      },
    ],
  });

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
      findByCourseAndStudent: vi.fn().mockResolvedValue(
        new Enrollment({
          id: 1,
          courseId: 100,
          studentId: 20,
          groupId: null,
          enrolledAt: new Date(),
        }),
      ),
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
    startAttemptUseCase = new StartAttemptUseCase(attemptRepository, eligibilityService);
    getAttemptSessionUseCase = new GetAttemptSessionUseCase(attemptRepository);
  });

  it('creates a new attempt with server timestamps and delivers questions without exposing isCorrect', async () => {
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);

    const createdAttempt = new Attempt({
      id: 77,
      examId: 10,
      studentId: 20,
      status: AttemptStatus.IN_PROGRESS,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      submittedAt: null,
    });
    vi.mocked(attemptRepository.createOrResumeAttemptAtomic).mockResolvedValue(createdAttempt);
    vi.mocked(attemptRepository.getAttemptSession).mockResolvedValue(makeSession(createdAttempt));

    const session = await startAttemptUseCase.execute(10, 20);

    expect(session.attempt.id).toBe(77);
    expect(session.questions).toHaveLength(1);
    for (const choice of session.questions[0].choices) {
      expect('isCorrect' in choice).toBe(false);
    }
  });

  it('caps expiresAt to exam.endsAt if exam closes before full durationMinutes', async () => {
    const tightEnd = new Date(Date.now() + 10 * 60 * 1000);
    vi.mocked(attemptRepository.findExamById).mockResolvedValue({
      ...baseExam,
      durationMinutes: 60,
      endsAt: tightEnd,
    });

    vi.mocked(attemptRepository.createOrResumeAttemptAtomic).mockImplementation(async (input) => {
      expect(input.expiresAt.getTime()).toBe(tightEnd.getTime());
      return new Attempt({
        id: 78,
        examId: 10,
        studentId: 20,
        status: AttemptStatus.IN_PROGRESS,
        startedAt: input.startedAt,
        expiresAt: input.expiresAt,
        submittedAt: null,
      });
    });
    vi.mocked(attemptRepository.getAttemptSession).mockImplementation(async () =>
      makeSession(
        new Attempt({
          id: 78,
          examId: 10,
          studentId: 20,
          status: AttemptStatus.IN_PROGRESS,
          startedAt: new Date(),
          expiresAt: tightEnd,
          submittedAt: null,
        }),
      ),
    );

    const session = await startAttemptUseCase.execute(10, 20);
    expect(session.attempt.id).toBe(78);
  });

  it('resumes an active in-progress attempt on page refresh without creating a duplicate', async () => {
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);
    const activeAttempt = new Attempt({
      id: 88,
      examId: 10,
      studentId: 20,
      status: AttemptStatus.IN_PROGRESS,
      startedAt: new Date(Date.now() - 5 * 60 * 1000),
      expiresAt: new Date(Date.now() + 25 * 60 * 1000),
      submittedAt: null,
    });
    vi.mocked(attemptRepository.findActiveAttempt).mockResolvedValue(activeAttempt);
    vi.mocked(attemptRepository.getAttemptSession).mockResolvedValue(makeSession(activeAttempt));

    const session = await startAttemptUseCase.execute(10, 20);

    expect(session.attempt.id).toBe(88);
    expect(attemptRepository.createOrResumeAttemptAtomic).not.toHaveBeenCalled();
  });

  it('prevents duplicate active attempts under concurrent start requests', async () => {
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);
    const sharedAttempt = new Attempt({
      id: 90,
      examId: 10,
      studentId: 20,
      status: AttemptStatus.IN_PROGRESS,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      submittedAt: null,
    });
    vi.mocked(attemptRepository.createOrResumeAttemptAtomic).mockResolvedValue(sharedAttempt);
    vi.mocked(attemptRepository.getAttemptSession).mockResolvedValue(makeSession(sharedAttempt));

    const [first, second] = await Promise.all([
      startAttemptUseCase.execute(10, 20),
      startAttemptUseCase.execute(10, 20),
    ]);

    expect(first.attempt.id).toBe(90);
    expect(second.attempt.id).toBe(90);
  });

  it('auto-expires a stale active attempt before enforcing maxAttempts', async () => {
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);
    const staleAttempt = new Attempt({
      id: 50,
      examId: 10,
      studentId: 20,
      status: AttemptStatus.IN_PROGRESS,
      startedAt: new Date(Date.now() - 40 * 60 * 1000),
      expiresAt: new Date(Date.now() - 5 * 60 * 1000),
      submittedAt: null,
    });
    vi.mocked(attemptRepository.findActiveAttempt).mockResolvedValue(staleAttempt);
    vi.mocked(attemptRepository.createOrResumeAttemptAtomic).mockResolvedValue(null);

    await expect(startAttemptUseCase.execute(10, 20)).rejects.toThrow(ConflictDomainException);
    expect(attemptRepository.submitAndGradeAttempt).toHaveBeenCalledWith(
      50,
      staleAttempt.expiresAt,
      AttemptStatus.EXPIRED,
      false,
    );
  });

  it('rejects session restoration when attempt belongs to another student', async () => {
    const otherStudentAttempt = new Attempt({
      id: 91,
      examId: 10,
      studentId: 999,
      status: AttemptStatus.IN_PROGRESS,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 20 * 60 * 1000),
      submittedAt: null,
    });
    vi.mocked(attemptRepository.getAttemptSession).mockResolvedValue(
      makeSession(otherStudentAttempt),
    );

    await expect(getAttemptSessionUseCase.execute(91, 20)).rejects.toThrow(
      ForbiddenDomainException,
    );
  });

  it('auto-submits and rejects session restoration if attempt expired', async () => {
    const expiredAttempt = new Attempt({
      id: 92,
      examId: 10,
      studentId: 20,
      status: AttemptStatus.IN_PROGRESS,
      startedAt: new Date(Date.now() - 40 * 60 * 1000),
      expiresAt: new Date(Date.now() - 1000),
      submittedAt: null,
    });
    vi.mocked(attemptRepository.getAttemptSession).mockResolvedValue(makeSession(expiredAttempt));
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);

    await expect(getAttemptSessionUseCase.execute(92, 20)).rejects.toThrow(
      ConflictDomainException,
    );
    expect(attemptRepository.submitAndGradeAttempt).toHaveBeenCalled();
  });

  it('throws NotFoundDomainException when exam does not exist', async () => {
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(null);

    await expect(startAttemptUseCase.execute(999, 20)).rejects.toThrow(NotFoundDomainException);
  });
});

