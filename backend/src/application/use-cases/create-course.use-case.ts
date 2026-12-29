import { Inject, Injectable } from '@nestjs/common';
import type { Course } from '../../domain/entities/course.entity.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../../domain/interfaces/course.repository.js';

export interface CreateCourseCommand {
  code: string;
  title: string;
  description?: string | null;
  instructorId: number;
}

@Injectable()
export class CreateCourseUseCase {
  constructor(@Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository) {}

  async execute(command: CreateCourseCommand): Promise<Course> {
    if (typeof command.code !== 'string' || !command.code.trim()) {
      throw new BadRequestDomainException('Course code cannot be empty');
    }
    if (typeof command.title !== 'string' || !command.title.trim()) {
      throw new BadRequestDomainException('Course title cannot be empty');
    }

    const code = command.code.trim().toUpperCase();
    const existing = await this.courses.findByCode(code);
    if (existing) {
      throw new ConflictDomainException(`Course code "${code}" is already in use`);
    }

    return this.courses.create({
      code,
      title: command.title.trim(),
      description: command.description?.trim() || null,
      instructorId: command.instructorId,
    });
  }
}
