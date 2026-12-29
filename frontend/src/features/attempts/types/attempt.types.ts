export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED';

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
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  startsAt: string | null;
  endsAt: string | null;
  maxAttempts: number;
  showResultsImmediately: boolean;
  attemptsUsed: number;
  activeAttemptId: number | null;
  canStart: boolean;
  unavailableReason: string | null;
}

export interface AttemptChoice {
  id: number;
  text: string;
  position: number;
}

export interface AttemptQuestion {
  questionId: number;
  position: number;
  points: number;
  text: string;
  choices: AttemptChoice[];
  selectedChoiceId: number | null;
}

export interface AttemptSession {
  attempt: {
    id: number;
    examId: number;
    studentId: number;
    status: AttemptStatus;
    startedAt: string;
    expiresAt: string;
    submittedAt: string | null;
  };
  examTitle: string;
  courseTitle: string;
  durationMinutes: number;
  totalPoints: number;
  serverNow: string;
  remainingSeconds: number;
  questions: AttemptQuestion[];
}
