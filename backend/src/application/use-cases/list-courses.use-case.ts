import { Inject, Injectable } from '@nestjs/common';
import type { Course } from '../../domain/entities/course.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../../domain/interfaces/course.repository.js';

@Injectable()
export class ListCoursesUseCase {
  constructor(@Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository) {}

  async execute(userId: number, role: UserRole): Promise<Course[]> {
    if (role === UserRole.ADMIN) {
      return this.courses.findAll();
    }
    if (role === UserRole.INSTRUCTOR) {
      return this.courses.findByInstructor(userId);
    }
    return this.courses.findByStudent(userId);
  }
}
