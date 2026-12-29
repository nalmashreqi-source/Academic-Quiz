import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  RESULT_REPOSITORY,
  type ResultRepository,
} from '../../domain/interfaces/result.repository.js';

@Injectable()
export class PublishExamResultsUseCase {
  constructor(
    @Inject(RESULT_REPOSITORY)
    private readonly resultRepository: ResultRepository,
  ) {}

  async execute(
    examId: number,
    actorId: number,
    actorRole: UserRole,
  ): Promise<{ examId: number; publishedCount: number; publishedAt: Date }> {
    const overview = await this.resultRepository.findExamResultsForInstructor(examId);
    if (!overview) {
      throw new NotFoundDomainException('Exam not found');
    }

    if (actorRole !== UserRole.ADMIN && overview.instructorId !== actorId) {
      throw new ForbiddenDomainException('You do not have permission to publish results for this exam');
    }

    const publishedAt = new Date();
    const publishedCount = await this.resultRepository.publishResultsForExam(examId, publishedAt);

    return {
      examId,
      publishedCount,
      publishedAt,
    };
  }
}
