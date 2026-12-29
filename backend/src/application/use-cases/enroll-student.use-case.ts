import { Inject, Injectable } from '@nestjs/common';
import type { EnrolledStudent } from '../../domain/entities/enrollment.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../../domain/interfaces/course.repository.js';
import {
  ENROLLMENT_REPOSITORY,
  type EnrollmentRepository,
} from '../../domain/interfaces/enrollment.repository.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';

export interface EnrollStudentCommand {
  courseId: number;
  studentEmail: string;
  actorId: number;
  actorRole: UserRole;
}

@Injectable()
export class EnrollStudentUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository,
  ) {}

  async execute(command: EnrollStudentCommand): Promise<EnrolledStudent> {
    const course = await this.courses.findById(command.courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (command.actorRole !== UserRole.ADMIN && !course.isOwnedBy(command.actorId)) {
      throw new ForbiddenDomainException('You do not have permission to enroll students here');
    }

    const email = command.studentEmail.trim().toLowerCase();
    const student = await this.users.findByEmail(email);
    if (!student) {
      throw new NotFoundDomainException(`No account found for email "${email}"`);
    }

    if (student.role !== UserRole.STUDENT) {
      throw new BadRequestDomainException('Only accounts with the STUDENT role can be enrolled');
    }

    if (!student.isActive) {
      throw new BadRequestDomainException('Cannot enroll an inactive student account');
    }

    const existing = await this.enrollments.findByCourseAndStudent(course.id, student.id);
    if (existing) {
      throw new ConflictDomainException('Student is already enrolled in this course');
    }

    const enrollment = await this.enrollments.enroll(course.id, student.id);
    return {
      enrollmentId: enrollment.id,
      studentId: student.id,
      fullName: student.fullName,
      email: student.email,
      groupId: enrollment.groupId,
      groupName: null,
      enrolledAt: enrollment.enrolledAt,
    };
  }
}
