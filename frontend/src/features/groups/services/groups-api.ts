import { apiRequest } from '../../../services/api/api-client';
import type {
  AssignedStudentGroup,
  CreateGroupPayload,
  Group,
  GroupSummary,
  UpdateGroupPayload,
} from '../../courses/types/course.types';

export const groupsApi = {
  list(courseId: number) {
    return apiRequest<GroupSummary[]>(`/courses/${courseId}/groups`, { method: 'GET' });
  },

  create(courseId: number, payload: CreateGroupPayload) {
    return apiRequest<Group>(`/courses/${courseId}/groups`, {
      method: 'POST',
      data: payload,
    });
  },

  update(courseId: number, groupId: number, payload: UpdateGroupPayload) {
    return apiRequest<Group>(`/courses/${courseId}/groups/${groupId}`, {
      method: 'PATCH',
      data: payload,
    });
  },

  remove(courseId: number, groupId: number) {
    return apiRequest<void>(`/courses/${courseId}/groups/${groupId}`, { method: 'DELETE' });
  },

  assignStudentGroup(courseId: number, studentId: number, groupId: number | null) {
    return apiRequest<AssignedStudentGroup>(`/courses/${courseId}/students/${studentId}/group`, {
      method: 'PATCH',
      data: { groupId },
    });
  },
};
