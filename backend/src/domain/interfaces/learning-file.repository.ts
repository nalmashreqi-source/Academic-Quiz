import type { LearningFile } from '../entities/learning-file.entity.js';

export interface CreateLearningFileInput {
  courseId: number;
  uploadedById: number;
  displayName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
}

export interface LearningFileRepository {
  findById(id: number): Promise<LearningFile | null>;
  listByCourse(courseId: number): Promise<LearningFile[]>;
  create(data: CreateLearningFileInput): Promise<LearningFile>;
  delete(id: number): Promise<void>;
}

export const LEARNING_FILE_REPOSITORY = Symbol('LEARNING_FILE_REPOSITORY');
