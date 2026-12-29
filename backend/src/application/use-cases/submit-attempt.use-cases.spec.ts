import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt, AttemptStatus, ExamStatus } from '../../domain/entities/attempt.entity.js';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type {
  AttemptRepository,
  ExamAccessRecord,
} from '../../domain/interfaces/attempt.repository.js';
import { SubmitAttemptUseCase } from './submit-attempt.use-case.js';

describe('Submit Attempt & Auto-Grading Use Case (FR-15, FR-16)', () => {
  let attemptRepository: AttemptRepository;
  let submitAttemptUseCase: SubmitAttemptUseCase;

  const activeAttempt = new Attempt({
    id: 50,
    examId: 10,
    studentId: 20,
    status: AttemptStatus.IN_PROGRESS,
    startedAt: new Date(Date.now() - 10 * 60 * 1000),
    expiresAt: new Date(Date.now() + 20 * 60 * 1000),
    submittedAt: null,
  });

  const baseExam: ExamAccessRecord = {
    id: 10,
    courseId: 100,
    groupId: null,
    courseCode: 'CS301',
    courseTitle: 'Software Engineering II',
    instructorId: 5,
    title: 'Midterm Exam',
    description: null,
    code: 'CS301-MID',
    durationMinutes: 30,
    totalPoints: 20,
    questionCount: 2,
    status: ExamStatus.PUBLISHED,
    startsAt: null,
    endsAt: null,
    maxAttempts: 1,
    showResultsImmediately: true,
  };

  beforeEach(() => {
    attemptRepository = {
      findCandidateExamsForStudent: vi.fn(),
      findExamByCode: vi.fn(),
      findExamById: vi.fn(),
      countStudentAttempts: vi.fn(),
      findActiveAttempt: vi.fn(),
      findAttemptById: vi.fn(),
      createOrResumeAttemptAtomic: vi.fn(),
      getAttemptSession: vi.fn(),
      isQuestionInExam: vi.fn(),
      isChoiceInQuestion: vi.fn(),
      upsertAnswer: vi.fn(),
      submitAndGradeAttempt: vi.fn(),
      listExamAttemptsForMonitoring: vi.fn(),
    };

    submitAttemptUseCase = new SubmitAttemptUseCase(attemptRepository);
  });

  it('submits an in-progress attempt, grades it, and returns score when showResultsImmediately is true', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(activeAttempt);
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);
    vi.mocked(attemptRepository.submitAndGradeAttempt).mockResolvedValue({
      score: 18,
      maxScore: 20,
      isPublished: true,
    });

    const result = await submitAttemptUseCase.execute(50, 20);

    expect(result.status).toBe(AttemptStatus.SUBMITTED);
    expect(result.isResultPublished).toBe(true);
    expect(result.score).toBe(18);
    expect(result.maxScore).toBe(20);
  });

  it('hides score upon submission when showResultsImmediately is false (BRULE-07)', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(activeAttempt);
    vi.mocked(attemptRepository.findExamById).mockResolvedValue({
      ...baseExam,
      showResultsImmediately: false,
    });
    vi.mocked(attemptRepository.submitAndGradeAttempt).mockResolvedValue({
      score: 18,
      maxScore: 20,
      isPublished: false,
    });

    const result = await submitAttemptUseCase.execute(50, 20);

    expect(result.status).toBe(AttemptStatus.SUBMITTED);
    expect(result.isResultPublished).toBe(false);
    expect(result.score).toBeNull();
    expect(result.maxScore).toBeNull();
  });

  it('marks attempt as EXPIRED when submitted after expiresAt', async () => {
    const expiredAttempt = new Attempt({
      ...activeAttempt,
      expiresAt: new Date(Date.now() - 5000),
    });
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(expiredAttempt);
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);
    vi.mocked(attemptRepository.submitAndGradeAttempt).mockResolvedValue({
      score: 10,
      maxScore: 20,
      isPublished: true,
    });

    const result = await submitAttemptUseCase.execute(50, 20);

    expect(result.status).toBe(AttemptStatus.EXPIRED);
    expect(attemptRepository.submitAndGradeAttempt).toHaveBeenCalledWith(
      50,
      expiredAttempt.expiresAt,
      AttemptStatus.EXPIRED,
      true,
    );
  });

  it('prevents duplicate submission of an already closed attempt (BRULE-04)', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(
      new Attempt({
        ...activeAttempt,
        status: AttemptStatus.SUBMITTED,
        submittedAt: new Date(),
      }),
    );

    await expect(submitAttemptUseCase.execute(50, 20)).rejects.toThrow(ConflictDomainException);
  });

  it('rejects submission by a student who does not own the attempt', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(activeAttempt);

    await expect(submitAttemptUseCase.execute(50, 999)).rejects.toThrow(ForbiddenDomainException);
  });

  it('throws NotFoundDomainException when attempt does not exist', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(null);

    await expect(submitAttemptUseCase.execute(404, 20)).rejects.toThrow(NotFoundDomainException);
  });
});

