import { apiRequest } from '../../../services/api/api-client';
import type {
  Course,
  CreateCoursePayload,
  EnrolledStudent,
  UpdateCoursePayload,
} from '../types/course.types';

export const coursesApi = {
  list() {
    return apiRequest<Course[]>('/courses', { method: 'GET' });
  },

  getById(courseId: number) {
    return apiRequest<Course>(`/courses/${courseId}`, { method: 'GET' });
  },

  create(payload: CreateCoursePayload) {
    return apiRequest<Course>('/courses', { method: 'POST', data: payload });
  },

  update(courseId: number, payload: UpdateCoursePayload) {
    return apiRequest<Course>(`/courses/${courseId}`, { method: 'PATCH', data: payload });
  },

  remove(courseId: number) {
    return apiRequest<void>(`/courses/${courseId}`, { method: 'DELETE' });
  },

  listStudents(courseId: number) {
    return apiRequest<EnrolledStudent[]>(`/courses/${courseId}/students`, { method: 'GET' });
  },

  enrollStudent(courseId: number, email: string) {
    return apiRequest<EnrolledStudent>(`/courses/${courseId}/students`, {
      method: 'POST',
      data: { email },
    });
  },

  unenrollStudent(courseId: number, studentId: number) {
    return apiRequest<void>(`/courses/${courseId}/students/${studentId}`, { method: 'DELETE' });
  },
};
