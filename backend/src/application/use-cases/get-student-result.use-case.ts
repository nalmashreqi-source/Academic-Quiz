import { Inject, Injectable } from '@nestjs/common';
import type { StudentResultView } from '../../domain/entities/result.entity.js';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  RESULT_REPOSITORY,
  type ResultRepository,
} from '../../domain/interfaces/result.repository.js';

@Injectable()
export class GetStudentResultUseCase {
  constructor(
    @Inject(RESULT_REPOSITORY)
    private readonly resultRepository: ResultRepository,
  ) {}

  async execute(attemptId: number, studentId: number): Promise<StudentResultView> {
    const result = await this.resultRepository.findAttemptResultForStudent(attemptId);
    if (!result) {
      throw new NotFoundDomainException('Attempt result not found');
    }

    if (result.studentId !== studentId) {
      throw new ForbiddenDomainException('You do not have permission to view another student result');
    }

    if (result.attemptStatus === 'IN_PROGRESS') {
      throw new ConflictDomainException('Result is not available while the attempt is still in progress');
    }

    return result;
  }
}
