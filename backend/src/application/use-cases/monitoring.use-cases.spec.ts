import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AttemptStatus, ExamStatus } from '../../domain/entities/attempt.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { AttemptRepository } from '../../domain/interfaces/attempt.repository.js';
import { MonitorExamUseCase } from './monitor-exam.use-case.js';

describe('Monitoring Use Case (FR-14, FR-18)', () => {
  let attemptRepository: AttemptRepository;
  let monitorExamUseCase: MonitorExamUseCase;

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

    monitorExamUseCase = new MonitorExamUseCase(attemptRepository);
  });

  it('auto-expires stale in-progress attempts and returns live status counts', async () => {
    const expiredDate = new Date(Date.now() - 5000);
    vi.mocked(attemptRepository.findExamById).mockResolvedValue({
      id: 10,
      courseId: 100,
      groupId: null,
      courseCode: 'CS301',
      courseTitle: 'SE II',
      instructorId: 5,
      title: 'Midterm',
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
    });

    vi.mocked(attemptRepository.listExamAttemptsForMonitoring)
      .mockResolvedValueOnce({
        examId: 10,
        examTitle: 'Midterm',
        instructorId: 5,
        status: 'PUBLISHED',
        durationMinutes: 30,
        totalQuestions: 2,
        attempts: [
          {
            attemptId: 1,
            studentId: 20,
            studentName: 'Student One',
            studentEmail: 's1@univ.edu',
            status: AttemptStatus.IN_PROGRESS,
            startedAt: new Date(Date.now() - 40 * 60 * 1000),
            expiresAt: expiredDate,
            submittedAt: null,
            answeredCount: 2,
            totalQuestions: 2,
            score: null,
            maxScore: null,
          },
          {
            attemptId: 2,
            studentId: 21,
            studentName: 'Student Two',
            studentEmail: 's2@univ.edu',
            status: AttemptStatus.SUBMITTED,
            startedAt: new Date(Date.now() - 15 * 60 * 1000),
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            submittedAt: new Date(),
            answeredCount: 2,
            totalQuestions: 2,
            score: 20,
            maxScore: 20,
          },
        ],
      })
      .mockResolvedValueOnce({
        examId: 10,
        examTitle: 'Midterm',
        instructorId: 5,
        status: 'PUBLISHED',
        durationMinutes: 30,
        totalQuestions: 2,
        attempts: [
          {
            attemptId: 1,
            studentId: 20,
            studentName: 'Student One',
            studentEmail: 's1@univ.edu',
            status: AttemptStatus.EXPIRED,
            startedAt: new Date(Date.now() - 40 * 60 * 1000),
            expiresAt: expiredDate,
            submittedAt: expiredDate,
            answeredCount: 2,
            totalQuestions: 2,
            score: 15,
            maxScore: 20,
          },
          {
            attemptId: 2,
            studentId: 21,
            studentName: 'Student Two',
            studentEmail: 's2@univ.edu',
            status: AttemptStatus.SUBMITTED,
            startedAt: new Date(Date.now() - 15 * 60 * 1000),
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            submittedAt: new Date(),
            answeredCount: 2,
            totalQuestions: 2,
            score: 20,
            maxScore: 20,
          },
        ],
      });

    const summary = await monitorExamUseCase.execute(10, 5, UserRole.INSTRUCTOR);

    expect(attemptRepository.submitAndGradeAttempt).toHaveBeenCalledWith(
      1,
      expiredDate,
      AttemptStatus.EXPIRED,
      false,
    );
    expect(summary.counts).toEqual({
      total: 2,
      inProgress: 0,
      submitted: 1,
      expired: 1,
    });
  });

  it('forbids an instructor from monitoring another instructor exam', async () => {
    vi.mocked(attemptRepository.listExamAttemptsForMonitoring).mockResolvedValue({
      examId: 10,
      examTitle: 'Midterm',
      instructorId: 5,
      status: 'PUBLISHED',
      durationMinutes: 30,
      totalQuestions: 2,
      attempts: [],
    });

    await expect(monitorExamUseCase.execute(10, 99, UserRole.INSTRUCTOR)).rejects.toThrow(
      ForbiddenDomainException,
    );
  });

  it('throws NotFoundDomainException when exam does not exist', async () => {
    vi.mocked(attemptRepository.listExamAttemptsForMonitoring).mockResolvedValue(null);

    await expect(monitorExamUseCase.execute(404, 5, UserRole.ADMIN)).rejects.toThrow(
      NotFoundDomainException,
    );
  });
});
