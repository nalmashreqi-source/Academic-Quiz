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

@Injectable()
export class DeleteCourseUseCase {
  constructor(@Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository) {}

  async execute(courseId: number, userId: number, role: UserRole): Promise<void> {
    const course = await this.courses.findById(courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (role !== UserRole.ADMIN && !course.isOwnedBy(userId)) {
      throw new ForbiddenDomainException('You do not have permission to delete this course');
    }

    await this.courses.deleteIfNoAssessments(course.id);
  }
}
