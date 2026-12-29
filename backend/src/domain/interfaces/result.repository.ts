import type {
  ExamResultsOverview,
  StudentAttemptHistoryItem,
  StudentResultView,
} from '../entities/result.entity.js';

export const RESULT_REPOSITORY = Symbol('RESULT_REPOSITORY');

export interface ResultRepository {
  findAttemptResultForStudent(attemptId: number): Promise<StudentResultView | null>;
  listStudentAttemptsHistory(studentId: number): Promise<StudentAttemptHistoryItem[]>;
  findExamResultsForInstructor(examId: number): Promise<ExamResultsOverview | null>;
  publishResultsForExam(examId: number, publishedAt: Date): Promise<number>;
}
