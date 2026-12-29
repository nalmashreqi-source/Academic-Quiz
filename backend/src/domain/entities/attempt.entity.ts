export enum AttemptStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  SUBMITTED = 'SUBMITTED',
  EXPIRED = 'EXPIRED',
}

export enum ExamStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CLOSED = 'CLOSED',
}

export interface AttemptProps {
  id: number;
  examId: number;
  studentId: number;
  status: AttemptStatus;
  startedAt: Date;
  expiresAt: Date;
  submittedAt: Date | null;
}

export class Attempt {
  readonly id: number;
  readonly examId: number;
  readonly studentId: number;
  readonly status: AttemptStatus;
  readonly startedAt: Date;
  readonly expiresAt: Date;
  readonly submittedAt: Date | null;

  constructor(props: AttemptProps) {
    this.id = props.id;
    this.examId = props.examId;
    this.studentId = props.studentId;
    this.status = props.status;
    this.startedAt = props.startedAt;
    this.expiresAt = props.expiresAt;
    this.submittedAt = props.submittedAt;
  }

  isExpired(now: Date = new Date()): boolean {
    return this.status === AttemptStatus.EXPIRED || now.getTime() > this.expiresAt.getTime();
  }
}

export interface ExamSummaryForStudent {
  id: number;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  title: string;
  description: string | null;
  code: string | null;
  durationMinutes: number;
  totalPoints: number;
  questionCount: number;
  status: ExamStatus;
  startsAt: Date | null;
  endsAt: Date | null;
  maxAttempts: number;
  showResultsImmediately: boolean;
  attemptsUsed: number;
  activeAttemptId: number | null;
  canStart: boolean;
  unavailableReason: string | null;
}

export interface AttemptChoiceView {
  id: number;
  text: string;
  position: number;
}

export interface AttemptQuestionView {
  questionId: number;
  position: number;
  points: number;
  text: string;
  choices: AttemptChoiceView[];
  selectedChoiceId: number | null;
}

export interface AttemptSessionView {
  attempt: Attempt;
  examTitle: string;
  courseTitle: string;
  durationMinutes: number;
  totalPoints: number;
  serverNow: Date;
  remainingSeconds: number;
  questions: AttemptQuestionView[];
}
