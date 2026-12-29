import { apiRequest } from '../../../services/api/api-client';
import type { ExamSummaryForStudent } from '../types/attempt.types';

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
};
