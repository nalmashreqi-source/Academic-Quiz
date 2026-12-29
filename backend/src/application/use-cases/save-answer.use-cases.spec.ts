import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt, AttemptStatus, ExamStatus } from '../../domain/entities/attempt.entity.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type {
  AttemptRepository,
  ExamAccessRecord,
} from '../../domain/interfaces/attempt.repository.js';
import { SaveAnswerUseCase } from './save-answer.use-case.js';

describe('Save Answer Use Case (FR-13, FR-14)', () => {
  let attemptRepository: AttemptRepository;
  let saveAnswerUseCase: SaveAnswerUseCase;

  const activeAttempt = new Attempt({
    id: 50,
    examId: 10,
    studentId: 20,
    status: AttemptStatus.IN_PROGRESS,
    startedAt: new Date(Date.now() - 5 * 60 * 1000),
    expiresAt: new Date(Date.now() + 25 * 60 * 1000),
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
    showResultsImmediately: false,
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

    saveAnswerUseCase = new SaveAnswerUseCase(attemptRepository);
  });

  it('saves or updates an answer during an active attempt (FR-13)', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(activeAttempt);
    vi.mocked(attemptRepository.isQuestionInExam).mockResolvedValue(true);
    vi.mocked(attemptRepository.isChoiceInQuestion).mockResolvedValue(true);

    const updatedAt = new Date();
    vi.mocked(attemptRepository.upsertAnswer).mockResolvedValue({
      id: 1,
      attemptId: 50,
      questionId: 101,
      choiceId: 1002,
      updatedAt,
    });

    const result = await saveAnswerUseCase.execute({
      attemptId: 50,
      studentId: 20,
      questionId: 101,
      choiceId: 1002,
    });

    expect(result.choiceId).toBe(1002);
    expect(attemptRepository.upsertAnswer).toHaveBeenCalledWith({
      attemptId: 50,
      questionId: 101,
      choiceId: 1002,
    });
  });

  it('rejects saving an answer when attempt does not belong to student', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(activeAttempt);

    await expect(
      saveAnswerUseCase.execute({
        attemptId: 50,
        studentId: 999,
        questionId: 101,
        choiceId: 1001,
      }),
    ).rejects.toThrow(ForbiddenDomainException);
  });

  it('rejects saving an answer when attempt is already submitted', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(
      new Attempt({
        ...activeAttempt,
        status: AttemptStatus.SUBMITTED,
        submittedAt: new Date(),
      }),
    );

    await expect(
      saveAnswerUseCase.execute({
        attemptId: 50,
        studentId: 20,
        questionId: 101,
        choiceId: 1001,
      }),
    ).rejects.toThrow(ConflictDomainException);
  });

  it('auto-expires attempt and rejects late answer after expiresAt (FR-14)', async () => {
    const expiredAttempt = new Attempt({
      ...activeAttempt,
      expiresAt: new Date(Date.now() - 1000),
    });
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(expiredAttempt);
    vi.mocked(attemptRepository.findExamById).mockResolvedValue(baseExam);

    await expect(
      saveAnswerUseCase.execute({
        attemptId: 50,
        studentId: 20,
        questionId: 101,
        choiceId: 1001,
      }),
    ).rejects.toThrow(ConflictDomainException);

    expect(attemptRepository.submitAndGradeAttempt).toHaveBeenCalledWith(
      50,
      expiredAttempt.expiresAt,
      AttemptStatus.EXPIRED,
      false,
    );
  });

  it('rejects when question does not belong to the exam', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(activeAttempt);
    vi.mocked(attemptRepository.isQuestionInExam).mockResolvedValue(false);

    await expect(
      saveAnswerUseCase.execute({
        attemptId: 50,
        studentId: 20,
        questionId: 999,
        choiceId: 1001,
      }),
    ).rejects.toThrow(BadRequestDomainException);
  });

  it('rejects when choice does not belong to the question', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(activeAttempt);
    vi.mocked(attemptRepository.isQuestionInExam).mockResolvedValue(true);
    vi.mocked(attemptRepository.isChoiceInQuestion).mockResolvedValue(false);

    await expect(
      saveAnswerUseCase.execute({
        attemptId: 50,
        studentId: 20,
        questionId: 101,
        choiceId: 8888,
      }),
    ).rejects.toThrow(BadRequestDomainException);
  });

  it('throws NotFoundDomainException when attempt does not exist', async () => {
    vi.mocked(attemptRepository.findAttemptById).mockResolvedValue(null);

    await expect(
      saveAnswerUseCase.execute({
        attemptId: 404,
        studentId: 20,
        questionId: 101,
        choiceId: 1001,
      }),
    ).rejects.toThrow(NotFoundDomainException);
  });
});
