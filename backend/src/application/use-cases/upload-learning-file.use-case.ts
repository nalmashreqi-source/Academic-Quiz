import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import type { LearningFile } from '../../domain/entities/learning-file.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { BadRequestDomainException, ForbiddenDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { LEARNING_FILE_STORAGE, type LearningFileStorage, type LearningFileUpload } from '../interfaces/learning-file-storage.interface.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';
import { LEARNING_FILE_REPOSITORY, type LearningFileRepository } from '../../domain/interfaces/learning-file.repository.js';
import { validateLearningFile } from './learning-file.rules.js';

@Injectable()
export class UploadLearningFileUseCase {
  constructor(
    @Inject(LEARNING_FILE_REPOSITORY) private readonly files: LearningFileRepository,
    @Inject(LEARNING_FILE_STORAGE) private readonly storage: LearningFileStorage,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(courseId: number, actorId: number, role: UserRole, file: LearningFileUpload): Promise<LearningFile> {
    const course = await this.courses.findById(courseId);
    if (!course) throw new NotFoundDomainException('Course not found');
    if (role !== UserRole.ADMIN && !course.isOwnedBy(actorId)) {
      throw new ForbiddenDomainException('You do not have permission to upload to this course');
    }
    const { extension, mimeType } = validateLearningFile(file);
    let displayName = '';
    for (let index = 0; index < file.originalname.length; index += 1) {
      const character = file.originalname.charAt(index);
      const code = character.charCodeAt(0);
      if (code >= 32 && code !== 127) displayName += character;
    }
    displayName = displayName.split('\\').pop()?.split('/').pop()?.trim() ?? '';
    if (!displayName || extname(displayName).toLowerCase() !== extension) {
      throw new BadRequestDomainException('Invalid learning file name');
    }
    const storageKey = `${randomUUID()}${extension}`;
    await this.storage.save(storageKey, file.buffer);
    try {
      return await this.files.create({
        courseId,
        uploadedById: actorId,
        displayName: displayName.slice(0, 255),
        storageKey,
        mimeType,
        sizeBytes: file.size,
      });
    } catch (error) {
      await this.storage.remove(storageKey);
      throw error;
    }
  }
}
