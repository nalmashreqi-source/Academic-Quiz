export interface LearningFileStorage {
  save(storageKey: string, content: Buffer): Promise<void>;
  remove(storageKey: string): Promise<void>;
  getPath(storageKey: string): string;
}

export interface LearningFileUpload {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export const LEARNING_FILE_STORAGE = Symbol('LEARNING_FILE_STORAGE');
