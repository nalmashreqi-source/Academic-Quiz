import type {
  Attempt,
  AttemptSessionView,
  AttemptStatus,
  ExamSummaryForStudent,
} from '../entities/attempt.entity.js';

export const ATTEMPT_REPOSITORY = Symbol('ATTEMPT_REPOSITORY');

export interface ExamAccessRecord {
  id: number;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  instructorId: number;
  title: string;
  description: string | null;
  code: string | null;
  durationMinutes: number;
  totalPoints: number;
  questionCount: number;
  status: string;
  startsAt: Date | null;
  endsAt: Date | null;
  maxAttempts: number;
  showResultsImmediately: boolean;
}

export interface CreateAttemptInput {
  examId: number;
  studentId: number;
  startedAt: Date;
  expiresAt: Date;
}

export interface SaveAnswerInput {
  attemptId: number;
  questionId: number;
  choiceId: number;
}

export interface SavedAnswerRecord {
  id: number;
  attemptId: number;
  questionId: number;
  choiceId: number;
  updatedAt: Date;
}

export interface MonitoredAttemptRecord {
  attemptId: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  status: AttemptStatus;
  startedAt: Date;
  expiresAt: Date;
  submittedAt: Date | null;
  answeredCount: number;
  totalQuestions: number;
  score: number | null;
  maxScore: number | null;
}

export interface AttemptRepository {
  findAvailableExamsForStudent(studentId: number): Promise<ExamSummaryForStudent[]>;
  findExamForStudentByCode(code: string, studentId: number): Promise<ExamAccessRecord | null>;
  findExamForStudentById(examId: number, studentId: number): Promise<ExamAccessRecord | null>;
  countStudentAttempts(examId: number, studentId: number): Promise<number>;
  findActiveAttempt(examId: number, studentId: number): Promise<Attempt | null>;
  findAttemptById(attemptId: number): Promise<Attempt | null>;
  createAttempt(input: CreateAttemptInput): Promise<Attempt>;
  getAttemptSession(attemptId: number, now: Date): Promise<AttemptSessionView | null>;
  isQuestionInExam(examId: number, questionId: number): Promise<boolean>;
  isChoiceInQuestion(questionId: number, choiceId: number): Promise<boolean>;
  upsertAnswer(input: SaveAnswerInput): Promise<SavedAnswerRecord>;
  submitAndGradeAttempt(
    attemptId: number,
    submittedAt: Date,
    status: AttemptStatus.SUBMITTED | AttemptStatus.EXPIRED,
    publishImmediately: boolean,
  ): Promise<{ score: number; maxScore: number; isPublished: boolean }>;
  listExamAttemptsForMonitoring(examId: number): Promise<{
    examId: number;
    examTitle: string;
    instructorId: number;
    status: string;
    durationMinutes: number;
    totalQuestions: number;
    attempts: MonitoredAttemptRecord[];
  } | null>;
}
