import { Inject, Injectable } from '@nestjs/common';
import type { ExamResultsOverview } from '../../domain/entities/result.entity.js';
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
export class GetExamResultsUseCase {
  constructor(
    @Inject(RESULT_REPOSITORY)
    private readonly resultRepository: ResultRepository,
  ) {}

  async execute(examId: number, actorId: number, actorRole: UserRole): Promise<ExamResultsOverview> {
    const overview = await this.resultRepository.findExamResultsForInstructor(examId);
    if (!overview) {
      throw new NotFoundDomainException('Exam not found');
    }

    if (actorRole !== UserRole.ADMIN && overview.instructorId !== actorId) {
      throw new ForbiddenDomainException('You do not have permission to view results for this exam');
    }

    return overview;
  }
}
