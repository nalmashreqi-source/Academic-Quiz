import { Inject, Injectable } from '@nestjs/common';
import type { LearningFile } from '../../domain/entities/learning-file.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ForbiddenDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';
import { LEARNING_FILE_REPOSITORY, type LearningFileRepository } from '../../domain/interfaces/learning-file.repository.js';

@Injectable()
export class ListLearningFilesUseCase {
  constructor(
    @Inject(LEARNING_FILE_REPOSITORY) private readonly files: LearningFileRepository,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(courseId: number, actorId: number, role: UserRole): Promise<LearningFile[]> {
    const course = await this.courses.findById(courseId);
    if (!course) throw new NotFoundDomainException('Course not found');
    if (role !== UserRole.ADMIN && !course.isOwnedBy(actorId)) {
      throw new ForbiddenDomainException('You do not have access to this course files');
    }
    return this.files.listByCourse(courseId);
  }
}
