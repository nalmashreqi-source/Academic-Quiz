import { apiRequest } from '../../../services/api/api-client';
import type { DraftPayload, EligibleQuestion, Exam } from '../types/exam.types';

export const examsApi = {
  list: () => apiRequest<Exam[]>('/exams'),
  get: (id: number) => apiRequest<Exam>(`/exams/${id}`),
  create: (payload: DraftPayload & { courseId: number }) => apiRequest<Exam>('/exams', { method: 'POST', data: payload }),
  update: (id: number, payload: DraftPayload) => apiRequest<Exam>(`/exams/${id}`, { method: 'PATCH', data: payload }),
  questions: (courseId: number) => apiRequest<EligibleQuestion[]>(`/exams/eligible-questions/${courseId}`),
  replaceQuestions: (id: number, questions: { questionId: number; points: number }[]) =>
    apiRequest<Exam>(`/exams/${id}/questions`, { method: 'PUT', data: { questions } }),
  publish: (id: number) => apiRequest<Exam>(`/exams/${id}/publish`, { method: 'POST' }),
};
