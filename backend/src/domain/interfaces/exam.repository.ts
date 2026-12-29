import type { EligibleQuestion, ExamDraftData, ExamQuestionInput, ExamView } from '../entities/exam.entity.js';

export const EXAM_REPOSITORY = Symbol('EXAM_REPOSITORY');

export interface ExamRepository {
  list(ownerId: number): Promise<ExamView[]>;
  findOwned(ownerId: number, examId: number): Promise<ExamView | null>;
  ownsCourse(ownerId: number, courseId: number): Promise<boolean>;
  groupBelongsToCourse(courseId: number, groupId: number): Promise<boolean>;
  eligibleQuestions(ownerId: number, courseId: number): Promise<EligibleQuestion[]>;
  create(courseId: number, data: ExamDraftData): Promise<ExamView>;
  updateDraft(ownerId: number, examId: number, data: ExamDraftData): Promise<ExamView>;
  replaceQuestions(ownerId: number, examId: number, questions: ExamQuestionInput[], totalPoints: number): Promise<ExamView>;
  publish(ownerId: number, examId: number, code: string, now: Date, totalPoints: number): Promise<ExamView>;
  transaction<T>(operation: (repo: ExamRepository) => Promise<T>): Promise<T>;
}
