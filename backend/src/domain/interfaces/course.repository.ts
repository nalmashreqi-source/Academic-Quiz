import type { Course } from '../entities/course.entity.js';

export interface CreateCourseInput {
  code: string;
  title: string;
  description: string | null;
  instructorId: number;
}

export interface UpdateCourseInput {
  code?: string;
  title?: string;
  description?: string | null;
}

export interface CourseAssessmentDependencies {
  examsCount: number;
  questionsCount: number;
  attemptsCount: number;
}

export interface CourseRepository {
  findById(id: number): Promise<Course | null>;
  findByCode(code: string): Promise<Course | null>;
  findAll(): Promise<Course[]>;
  findByInstructor(instructorId: number): Promise<Course[]>;
  findByStudent(studentId: number): Promise<Course[]>;
  countAssessmentDependencies(courseId: number): Promise<CourseAssessmentDependencies>;
  create(data: CreateCourseInput): Promise<Course>;
  update(id: number, data: UpdateCourseInput): Promise<Course>;
  delete(id: number): Promise<void>;
  deleteIfNoAssessments(id: number): Promise<void>;
}

export const COURSE_REPOSITORY = Symbol('COURSE_REPOSITORY');
