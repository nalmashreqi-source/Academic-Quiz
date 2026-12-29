import { apiRequest } from '../../../services/api/api-client';
import type { AttemptSession, ExamSummaryForStudent } from '../types/attempt.types';

export interface SavedAnswerResponse {
  id: number;
  attemptId: number;
  questionId: number;
  choiceId: number;
  updatedAt: string;
}

export interface SubmitAttemptResponse {
  attemptId: number;
  examId: number;
  status: 'SUBMITTED' | 'EXPIRED';
  submittedAt: string;
  isResultPublished: boolean;
  score: number | null;
  maxScore: number | null;
}

export const attemptsApi = {
  listAvailableExams() {
    return apiRequest<ExamSummaryForStudent[]>('/attempts/available-exams', {
      method: 'GET',
    });
  },

  joinExam(payload: { code?: string; examId?: number }) {
    return apiRequest<ExamSummaryForStudent>('/attempts/join', {
      method: 'POST',
      data: payload,
    });
  },

  getExamInstructions(examId: number) {
    return apiRequest<ExamSummaryForStudent>(`/attempts/exams/${examId}/instructions`, {
      method: 'GET',
    });
  },

  startAttempt(examId: number) {
    return apiRequest<AttemptSession>(`/attempts/exams/${examId}/start`, {
      method: 'POST',
    });
  },

  getAttemptSession(attemptId: number) {
    return apiRequest<AttemptSession>(`/attempts/${attemptId}/session`, {
      method: 'GET',
    });
  },

  saveAnswer(attemptId: number, payload: { questionId: number; choiceId: number }) {
    return apiRequest<SavedAnswerResponse>(`/attempts/${attemptId}/answers`, {
      method: 'PUT',
      data: payload,
    });
  },

  submitAttempt(attemptId: number) {
    return apiRequest<SubmitAttemptResponse>(`/attempts/${attemptId}/submit`, {
      method: 'POST',
    });
  },
};
