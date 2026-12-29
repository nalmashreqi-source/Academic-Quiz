import type { Group, GroupSummary } from '../entities/group.entity.js';

export interface CreateGroupInput {
  courseId: number;
  name: string;
  description: string | null;
}

export interface UpdateGroupInput {
  name?: string;
  description?: string | null;
}

export interface GroupDependenciesCount {
  studentsCount: number;
  examsCount: number;
}

export interface GroupRepository {
  findById(id: number): Promise<Group | null>;
  findByCourseAndId(courseId: number, groupId: number): Promise<Group | null>;
  findByCourseAndName(courseId: number, name: string): Promise<Group | null>;
  listByCourse(courseId: number): Promise<GroupSummary[]>;
  countDependencies(courseId: number, groupId: number): Promise<GroupDependenciesCount>;
  create(data: CreateGroupInput): Promise<Group>;
  update(courseId: number, groupId: number, data: UpdateGroupInput): Promise<Group>;
  delete(courseId: number, groupId: number): Promise<void>;
}

export const GROUP_REPOSITORY = Symbol('GROUP_REPOSITORY');
