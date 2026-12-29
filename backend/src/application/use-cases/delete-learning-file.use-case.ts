import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ForbiddenDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';
import { LEARNING_FILE_REPOSITORY, type LearningFileRepository } from '../../domain/interfaces/learning-file.repository.js';
import { LEARNING_FILE_STORAGE, type LearningFileStorage } from '../interfaces/learning-file-storage.interface.js';

@Injectable()
export class DeleteLearningFileUseCase {
  constructor(
    @Inject(LEARNING_FILE_REPOSITORY) private readonly files: LearningFileRepository,
    @Inject(LEARNING_FILE_STORAGE) private readonly storage: LearningFileStorage,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(id: number, actorId: number, role: UserRole): Promise<void> {
    const file = await this.files.findById(id);
    if (!file) throw new NotFoundDomainException('Learning file not found');
    const course = await this.courses.findById(file.courseId);
    if (!course || (role !== UserRole.ADMIN && !course.isOwnedBy(actorId))) {
      throw new ForbiddenDomainException('You do not have permission to delete this learning file');
    }
    await this.storage.remove(file.storageKey);
    await this.files.delete(id);
  }
}
