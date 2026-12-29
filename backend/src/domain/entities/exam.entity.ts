export type ExamState = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type ExamDisplayState = 'DRAFT' | 'SCHEDULED' | 'AVAILABLE' | 'ENDED';

export interface ExamQuestionView {
  questionId: number;
  position: number;
  points: number;
  text: string;
}
export interface ExamView {
  id: number;
  courseId: number;
  courseTitle: string;
  groupId: number | null;
  groupName: string | null;
  title: string;
  description: string | null;
  durationMinutes: number;
  totalPoints: number;
  status: ExamState;
  code: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  publishedAt: Date | null;
  maxAttempts: number;
  showResultsImmediately: boolean;
  createdAt: Date;
  updatedAt: Date;
  questions: ExamQuestionView[];
}
export interface ExamDraftInput {
  title: string;
  description?: string | null;
  durationMinutes: number;
  groupId?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  maxAttempts?: number;
  showResultsImmediately?: boolean;
}
export interface ExamDraftData {
  title: string;
  description: string | null;
  durationMinutes: number;
  groupId: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  maxAttempts: number;
  showResultsImmediately: boolean;
}
export interface ExamQuestionInput {
  questionId: number;
  points: number;
}
export interface EligibleQuestion {
  id: number;
  text: string;
  points: number;
}
export function displayExamState(exam: Pick<ExamView, 'status' | 'startsAt' | 'endsAt'>, now = new Date()): ExamDisplayState {
  if (exam.status === 'DRAFT') return 'DRAFT';
  if (exam.status === 'CLOSED' || (exam.endsAt && exam.endsAt <= now)) return 'ENDED';
  if (exam.startsAt && exam.startsAt > now) return 'SCHEDULED';
  // A legacy published exam without dates cannot safely be offered as available.
  return exam.startsAt && exam.endsAt ? 'AVAILABLE' : 'ENDED';
}
