import { apiClient, apiRequest } from '../../../services/api/api-client';
import type { LearningFile, Question, QuestionPayload, QuestionSummary } from '../types/question.types';

export const questionsApi = {
  list(params?: { courseId?: number; search?: string }) { return apiRequest<QuestionSummary[]>('/questions', { method: 'GET', params }); },
  getById(id: number) { return apiRequest<Question>(`/questions/${id}`, { method: 'GET' }); },
  create(payload: QuestionPayload) { return apiRequest<Question>('/questions', { method: 'POST', data: payload }); },
  update(id: number, payload: Omit<QuestionPayload, 'courseId'>) {
    return apiRequest<Question>(`/questions/${id}`, {
      method: 'PATCH',
      data: {
        text: payload.text,
        points: payload.points,
        choices: payload.choices.map((choice) => ({
          text: choice.text,
          isCorrect: choice.isCorrect,
          position: choice.position,
        })),
      },
    });
  },
  remove(id: number) { return apiRequest<void>(`/questions/${id}`, { method: 'DELETE' }); },
};

export const learningFilesApi = {
  list(courseId: number) { return apiRequest<LearningFile[]>('/learning-files', { method: 'GET', params: { courseId } }); },
  upload(courseId: number, file: File) {
    const data = new FormData(); data.append('courseId', String(courseId)); data.append('file', file);
    return apiRequest<LearningFile>('/learning-files', { method: 'POST', data });
  },
  async download(id: number, displayName: string) {
    const response = await apiClient.get<Blob>(`/learning-files/${id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(response.data); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = displayName; anchor.click(); URL.revokeObjectURL(url);
  },
  remove(id: number) { return apiRequest<void>(`/learning-files/${id}`, { method: 'DELETE' }); },
};
