import { Inject, Injectable } from '@nestjs/common';
import { AttemptStatus } from '../../domain/entities/attempt.entity.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
  type SavedAnswerRecord,
} from '../../domain/interfaces/attempt.repository.js';

export interface SaveAnswerCommand {
  attemptId: number;
  studentId: number;
  questionId: number;
  choiceId: number;
}

@Injectable()
export class SaveAnswerUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
  ) {}

  async execute(command: SaveAnswerCommand): Promise<SavedAnswerRecord> {
    const attempt = await this.attemptRepository.findAttemptById(command.attemptId);
    if (!attempt) {
      throw new NotFoundDomainException('Attempt not found');
    }

    if (attempt.studentId !== command.studentId) {
      throw new ForbiddenDomainException('You do not have permission to modify this attempt');
    }

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new ConflictDomainException('Cannot save answer because the attempt is already closed');
    }

    const now = new Date();
    if (attempt.isExpired(now)) {
      const exam = await this.attemptRepository.findExamById(attempt.examId);
      await this.attemptRepository.submitAndGradeAttempt(
        attempt.id,
        attempt.expiresAt,
        AttemptStatus.EXPIRED,
        exam?.showResultsImmediately ?? false,
      );
      throw new ConflictDomainException('Attempt time has expired; late answers are not accepted');
    }

    const questionBelongsToExam = await this.attemptRepository.isQuestionInExam(
      attempt.examId,
      command.questionId,
    );
    if (!questionBelongsToExam) {
      throw new BadRequestDomainException('Question does not belong to this exam');
    }

    const choiceBelongsToQuestion = await this.attemptRepository.isChoiceInQuestion(
      command.questionId,
      command.choiceId,
    );
    if (!choiceBelongsToQuestion) {
      throw new BadRequestDomainException('Choice does not belong to the specified question');
    }

    return this.attemptRepository.upsertAnswer({
      attemptId: attempt.id,
      questionId: command.questionId,
      choiceId: command.choiceId,
    });
  }
}
