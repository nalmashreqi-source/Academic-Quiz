import { Inject, Injectable } from '@nestjs/common';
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
export class UnenrollStudentUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository,
  ) {}

  async execute(
    courseId: number,
    studentId: number,
    actorId: number,
    actorRole: UserRole,
  ): Promise<void> {
    const course = await this.courses.findById(courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (actorRole !== UserRole.ADMIN && !course.isOwnedBy(actorId)) {
      throw new ForbiddenDomainException('You do not have permission to remove students here');
    }

    const existing = await this.enrollments.findByCourseAndStudent(course.id, studentId);
    if (!existing) {
      throw new NotFoundDomainException('Student is not enrolled in this course');
    }

    await this.enrollments.unenroll(course.id, studentId);
  }
}
