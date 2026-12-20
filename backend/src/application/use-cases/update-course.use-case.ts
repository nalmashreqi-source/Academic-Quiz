import { Inject, Injectable } from '@nestjs/common';
import type { Course } from '../../domain/entities/course.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../../domain/interfaces/course.repository.js';

export interface UpdateCourseCommand {
  courseId: number;
  userId: number;
  role: UserRole;
  code?: string;
  title?: string;
  description?: string | null;
}

@Injectable()
export class UpdateCourseUseCase {
  constructor(@Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository) {}

  async execute(command: UpdateCourseCommand): Promise<Course> {
    const course = await this.courses.findById(command.courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (command.role !== UserRole.ADMIN && !course.isOwnedBy(command.userId)) {
      throw new ForbiddenDomainException('You do not have permission to update this course');
    }

    let nextCode: string | undefined;
    if (command.code !== undefined) {
      nextCode = command.code.trim().toUpperCase();
      if (nextCode !== course.code) {
        const existing = await this.courses.findByCode(nextCode);
        if (existing) {
          throw new ConflictDomainException(`Course code "${nextCode}" is already in use`);
        }
      }
    }

    return this.courses.update(course.id, {
      ...(nextCode !== undefined ? { code: nextCode } : {}),
      ...(command.title !== undefined ? { title: command.title.trim() } : {}),
      ...(command.description !== undefined
        ? { description: command.description?.trim() || null }
        : {}),
    });
  }
}
