import type { Question, QuestionChoiceProps, QuestionSummary } from '../entities/question.entity.js';

export interface QuestionFilter {
  courseId?: number;
  instructorId?: number;
  search?: string;
}

export interface CreateQuestionInput {
  courseId: number;
  createdById: number;
  text: string;
  points: number;
  choices: QuestionChoiceProps[];
}

export interface UpdateQuestionInput {
  text?: string;
  points?: number;
  choices?: QuestionChoiceProps[];
}

export interface QuestionProtection {
  publishedExamCount: number;
  answerCount: number;
}

export interface QuestionRepository {
  findById(id: number): Promise<Question | null>;
  list(filter: QuestionFilter): Promise<QuestionSummary[]>;
  create(data: CreateQuestionInput): Promise<Question>;
  update(id: number, data: UpdateQuestionInput): Promise<Question>;
  delete(id: number): Promise<void>;
  getProtection(id: number): Promise<QuestionProtection>;
}

export const QUESTION_REPOSITORY = Symbol('QUESTION_REPOSITORY');
