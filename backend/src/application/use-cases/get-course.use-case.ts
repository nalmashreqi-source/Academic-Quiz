import { Inject, Injectable } from '@nestjs/common';
import type { Course } from '../../domain/entities/course.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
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

@Injectable()
export class GetCourseUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository,
  ) {}

  async execute(courseId: number, userId: number, role: UserRole): Promise<Course> {
    const course = await this.courses.findById(courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (role === UserRole.ADMIN || course.isOwnedBy(userId)) {
      return course;
    }

    if (role === UserRole.STUDENT) {
      const enrollment = await this.enrollments.findByCourseAndStudent(courseId, userId);
      if (enrollment) {
        return course;
      }
    }

    throw new ForbiddenDomainException('You do not have access to this course');
  }
}
