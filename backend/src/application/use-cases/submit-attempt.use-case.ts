import { Inject, Injectable } from '@nestjs/common';
import { AttemptStatus } from '../../domain/entities/attempt.entity.js';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
} from '../../domain/interfaces/attempt.repository.js';

export interface SubmitAttemptResponse {
  attemptId: number;
  examId: number;
  status: AttemptStatus.SUBMITTED | AttemptStatus.EXPIRED;
  submittedAt: Date;
  isResultPublished: boolean;
  score: number | null;
  maxScore: number | null;
}

@Injectable()
export class SubmitAttemptUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
  ) {}

  async execute(attemptId: number, studentId: number): Promise<SubmitAttemptResponse> {
    const attempt = await this.attemptRepository.findAttemptById(attemptId);
    if (!attempt) {
      throw new NotFoundDomainException('Attempt not found');
    }

    if (attempt.studentId !== studentId) {
      throw new ForbiddenDomainException('You do not have permission to submit this attempt');
    }

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new ConflictDomainException('This attempt has already been submitted or closed');
    }

    const exam = await this.attemptRepository.findExamById(attempt.examId);
    if (!exam) {
      throw new NotFoundDomainException('Associated exam not found');
    }

    const now = new Date();
    const expired = attempt.isExpired(now);
    const finalStatus = expired ? AttemptStatus.EXPIRED : AttemptStatus.SUBMITTED;
    const submittedAt = expired ? attempt.expiresAt : now;

    const graded = await this.attemptRepository.submitAndGradeAttempt(
      attempt.id,
      submittedAt,
      finalStatus,
      exam.showResultsImmediately,
    );

    return {
      attemptId: attempt.id,
      examId: attempt.examId,
      status: finalStatus,
      submittedAt,
      isResultPublished: graded.isPublished,
      score: graded.isPublished ? graded.score : null,
      maxScore: graded.isPublished ? graded.maxScore : null,
    };
  }
}
