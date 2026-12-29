export type ExamStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type ExamDisplayStatus = 'DRAFT' | 'SCHEDULED' | 'AVAILABLE' | 'ENDED';
export interface ExamQuestion {
  questionId: number;
  position: number;
  text: string;
  points: number;
}
export interface Exam {
  id: number;
  courseId: number;
  courseTitle: string;
  groupId: number | null;
  groupName: string | null;
  title: string;
  description: string | null;
  durationMinutes: number;
  totalPoints: number;
  status: ExamStatus;
  displayStatus: ExamDisplayStatus;
  code: string | null;
  startsAt: string | null;
  endsAt: string | null;
  publishedAt: string | null;
  maxAttempts: number;
  showResultsImmediately: boolean;
  questions: ExamQuestion[];
  createdAt: string;
  updatedAt: string;
}
export interface DraftPayload {
  title: string;
  description: string | null;
  durationMinutes: number;
  groupId: number | null;
  startsAt: string | null;
  endsAt: string | null;
  maxAttempts: number;
  showResultsImmediately: boolean;
}
export interface EligibleQuestion { id: number; text: string; points: number }
