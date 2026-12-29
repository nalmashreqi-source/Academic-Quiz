import type { EnrolledStudent, Enrollment } from '../entities/enrollment.entity.js';

export interface EnrollmentRepository {
  findByCourseAndStudent(courseId: number, studentId: number): Promise<Enrollment | null>;
  listStudentsByCourse(courseId: number): Promise<EnrolledStudent[]>;
  enroll(courseId: number, studentId: number): Promise<Enrollment>;
  assignGroup(courseId: number, studentId: number, groupId: number | null): Promise<Enrollment>;
  unenroll(courseId: number, studentId: number): Promise<void>;
}

export const ENROLLMENT_REPOSITORY = Symbol('ENROLLMENT_REPOSITORY');
