import { apiRequest } from '../../../services/api/api-client';
import type { InstructorWorkspace, WorkspaceOverview } from '../types/auth.types';

export const workspaceApi = {
  getOverview() {
    return apiRequest<WorkspaceOverview>('/workspace/overview', {
      method: 'GET',
    });
  },

  getInstructorWorkspace() {
    return apiRequest<InstructorWorkspace>('/workspace/instructor', {
      method: 'GET',
    });
  },
};
