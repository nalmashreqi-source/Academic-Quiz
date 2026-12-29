import { Inject, Injectable } from '@nestjs/common';
import { AttemptStatus, type AttemptSessionView } from '../../domain/entities/attempt.entity.js';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
} from '../../domain/interfaces/attempt.repository.js';

@Injectable()
export class GetAttemptSessionUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
  ) {}

  async execute(attemptId: number, studentId: number): Promise<AttemptSessionView> {
    const now = new Date();
    const session = await this.attemptRepository.getAttemptSession(attemptId, now);

    if (!session) {
      throw new NotFoundDomainException('Attempt not found');
    }

    if (session.attempt.studentId !== studentId) {
      throw new ForbiddenDomainException('You do not have permission to access this attempt');
    }

    if (session.attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new ConflictDomainException('This attempt has already been closed');
    }

    if (session.attempt.isExpired(now)) {
      const exam = await this.attemptRepository.findExamById(session.attempt.examId);
      await this.attemptRepository.submitAndGradeAttempt(
        attemptId,
        session.attempt.expiresAt,
        AttemptStatus.EXPIRED,
        exam?.showResultsImmediately ?? false,
      );
      throw new ConflictDomainException('Attempt time has expired and it was automatically submitted');
    }

    return session;
  }
}
