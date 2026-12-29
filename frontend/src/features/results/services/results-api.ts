import { apiRequest } from '../../../services/api/api-client';

export interface StudentQuestionBreakdown {
  questionId: number;
  position: number;
  text: string;
  points: number;
  selectedChoiceId: number | null;
  selectedChoiceText: string | null;
  correctChoiceId: number | null;
  correctChoiceText: string | null;
  isCorrect: boolean;
  earnedPoints: number;
}

export interface StudentResultView {
  attemptId: number;
  examId: number;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  studentId: number;
  attemptStatus: string;
  submittedAt: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  score: number | null;
  maxScore: number | null;
  percentage: number | null;
  breakdown: StudentQuestionBreakdown[];
}

export interface StudentAttemptHistoryItem {
  attemptId: number;
  examId: number;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  isPublished: boolean;
  score: number | null;
  maxScore: number | null;
}

export interface ExamResultRow {
  attemptId: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  attemptStatus: string;
  submittedAt: string | null;
  score: number;
  maxScore: number;
  percentage: number;
  isPublished: boolean;
  publishedAt: string | null;
}

export interface ExamResultsOverview {
  examId: number;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  instructorId: number;
  totalPoints: number;
  showResultsImmediately: boolean;
  results: ExamResultRow[];
}

export const resultsApi = {
  listMyHistory() {
    return apiRequest<StudentAttemptHistoryItem[]>('/results/my-history', {
      method: 'GET',
    });
  },

  getMyAttemptResult(attemptId: number) {
    return apiRequest<StudentResultView>(`/results/attempts/${attemptId}`, {
      method: 'GET',
    });
  },

  getExamResults(examId: number) {
    return apiRequest<ExamResultsOverview>(`/results/exams/${examId}`, {
      method: 'GET',
    });
  },

  publishExamResults(examId: number) {
    return apiRequest<{ examId: number; publishedCount: number; publishedAt: string }>(
      `/results/exams/${examId}/publish`,
      { method: 'POST' },
    );
  },
};
