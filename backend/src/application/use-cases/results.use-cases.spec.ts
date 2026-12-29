import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { ResultRepository } from '../../domain/interfaces/result.repository.js';
import { GetExamResultsUseCase } from './get-exam-results.use-case.js';
import { GetStudentResultUseCase } from './get-student-result.use-case.js';
import { ListStudentResultsHistoryUseCase } from './list-student-results-history.use-case.js';
import { PublishExamResultsUseCase } from './publish-exam-results.use-case.js';

describe('Results Use Cases (FR-17, UC-07)', () => {
  let resultRepository: ResultRepository;
  let getStudentResultUseCase: GetStudentResultUseCase;
  let listHistoryUseCase: ListStudentResultsHistoryUseCase;
  let getExamResultsUseCase: GetExamResultsUseCase;
  let publishExamResultsUseCase: PublishExamResultsUseCase;

  beforeEach(() => {
    resultRepository = {
      findAttemptResultForStudent: vi.fn(),
      listStudentAttemptsHistory: vi.fn(),
      findExamResultsForInstructor: vi.fn(),
      publishResultsForExam: vi.fn(),
    };

    getStudentResultUseCase = new GetStudentResultUseCase(resultRepository);
    listHistoryUseCase = new ListStudentResultsHistoryUseCase(resultRepository);
    getExamResultsUseCase = new GetExamResultsUseCase(resultRepository);
    publishExamResultsUseCase = new PublishExamResultsUseCase(resultRepository);
  });

  it('returns published result and breakdown to the owning student', async () => {
    vi.mocked(resultRepository.findAttemptResultForStudent).mockResolvedValue({
      attemptId: 50,
      examId: 10,
      examTitle: 'Midterm',
      courseCode: 'CS301',
      courseTitle: 'SE II',
      studentId: 20,
      attemptStatus: 'SUBMITTED',
      submittedAt: new Date(),
      isPublished: true,
      publishedAt: new Date(),
      score: 18,
      maxScore: 20,
      percentage: 90,
      breakdown: [],
    });

    const res = await getStudentResultUseCase.execute(50, 20);
    expect(res.isPublished).toBe(true);
    expect(res.score).toBe(18);
  });

  it('prevents a student from viewing another student result', async () => {
    vi.mocked(resultRepository.findAttemptResultForStudent).mockResolvedValue({
      attemptId: 50,
      examId: 10,
      examTitle: 'Midterm',
      courseCode: 'CS301',
      courseTitle: 'SE II',
      studentId: 999,
      attemptStatus: 'SUBMITTED',
      submittedAt: new Date(),
      isPublished: true,
      publishedAt: new Date(),
      score: 18,
      maxScore: 20,
      percentage: 90,
      breakdown: [],
    });

    await expect(getStudentResultUseCase.execute(50, 20)).rejects.toThrow(ForbiddenDomainException);
  });

  it('rejects viewing result while attempt is still IN_PROGRESS', async () => {
    vi.mocked(resultRepository.findAttemptResultForStudent).mockResolvedValue({
      attemptId: 50,
      examId: 10,
      examTitle: 'Midterm',
      courseCode: 'CS301',
      courseTitle: 'SE II',
      studentId: 20,
      attemptStatus: 'IN_PROGRESS',
      submittedAt: null,
      isPublished: false,
      publishedAt: null,
      score: null,
      maxScore: null,
      percentage: null,
      breakdown: [],
    });

    await expect(getStudentResultUseCase.execute(50, 20)).rejects.toThrow(ConflictDomainException);
  });

  it('allows course instructor to view and publish exam results, and blocks other instructors', async () => {
    vi.mocked(resultRepository.findExamResultsForInstructor).mockResolvedValue({
      examId: 10,
      examTitle: 'Midterm',
      courseCode: 'CS301',
      courseTitle: 'SE II',
      instructorId: 5,
      totalPoints: 20,
      showResultsImmediately: false,
      results: [],
    });
    vi.mocked(resultRepository.publishResultsForExam).mockResolvedValue(4);

    const overview = await getExamResultsUseCase.execute(10, 5, UserRole.INSTRUCTOR);
    expect(overview.examId).toBe(10);

    const pub = await publishExamResultsUseCase.execute(10, 5, UserRole.INSTRUCTOR);
    expect(pub.publishedCount).toBe(4);

    await expect(getExamResultsUseCase.execute(10, 88, UserRole.INSTRUCTOR)).rejects.toThrow(
      ForbiddenDomainException,
    );
  });

  it('throws NotFoundDomainException when result or exam does not exist', async () => {
    vi.mocked(resultRepository.findAttemptResultForStudent).mockResolvedValue(null);
    await expect(getStudentResultUseCase.execute(404, 20)).rejects.toThrow(NotFoundDomainException);

    const history = await listHistoryUseCase.execute(20);
    expect(history).toBeUndefined();
  });
});
