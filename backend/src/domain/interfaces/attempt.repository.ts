import type {
  Attempt,
  AttemptSessionView,
  AttemptStatus,
} from '../entities/attempt.entity.js';

export const ATTEMPT_REPOSITORY = Symbol('ATTEMPT_REPOSITORY');

export interface ExamAccessRecord {
  id: number;
  courseId: number;
  groupId: number | null;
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
  maxAttempts: number;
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
  findCandidateExamsForStudent(studentId: number): Promise<ExamAccessRecord[]>;
  findExamByCode(code: string): Promise<ExamAccessRecord | null>;
  findExamById(examId: number): Promise<ExamAccessRecord | null>;
  countStudentAttempts(examId: number, studentId: number): Promise<number>;
  findActiveAttempt(examId: number, studentId: number): Promise<Attempt | null>;
  findAttemptById(attemptId: number): Promise<Attempt | null>;
  createOrResumeAttemptAtomic(input: CreateAttemptInput): Promise<Attempt | null>;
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
