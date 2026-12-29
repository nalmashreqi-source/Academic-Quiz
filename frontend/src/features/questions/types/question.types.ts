export interface QuestionChoice {
  id?: number;
  text: string;
  isCorrect: boolean;
  position: number;
}

export interface QuestionSummary {
  id: number;
  courseId: number;
  createdById: number;
  text: string;
  points: number;
  choicesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Question extends QuestionSummary { choices: QuestionChoice[]; }

export interface QuestionPayload {
  courseId: number;
  text: string;
  points: number;
  choices: QuestionChoice[];
}

export interface LearningFile {
  id: number;
  courseId: number;
  uploadedById: number;
  displayName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}
