import { Inject, Injectable } from '@nestjs/common';
import {
  AttemptStatus,
  ExamStatus,
  type AttemptSessionView,
} from '../../domain/entities/attempt.entity.js';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
} from '../../domain/interfaces/attempt.repository.js';
import { ExamEligibilityService } from '../services/exam-eligibility.service.js';

@Injectable()
export class StartAttemptUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
    private readonly examEligibilityService: ExamEligibilityService,
  ) {}

  async execute(examId: number, studentId: number): Promise<AttemptSessionView> {
    const exam = await this.attemptRepository.findExamById(examId);
    if (!exam) {
      throw new NotFoundDomainException('Exam not found');
    }

    await this.examEligibilityService.assertEligible({
      courseId: exam.courseId,
      studentId,
      examGroupId: exam.groupId,
    });

    if (exam.status !== ExamStatus.PUBLISHED) {
      throw new ForbiddenDomainException('This exam is not currently published');
    }

    const now = new Date();
    const activeAttempt = await this.attemptRepository.findActiveAttempt(exam.id, studentId);

    if (activeAttempt) {
      if (!activeAttempt.isExpired(now)) {
        const session = await this.attemptRepository.getAttemptSession(activeAttempt.id, now);
        if (session) {
          return session;
        }
      } else {
        await this.attemptRepository.submitAndGradeAttempt(
          activeAttempt.id,
          activeAttempt.expiresAt,
          AttemptStatus.EXPIRED,
          exam.showResultsImmediately,
        );
      }
    }

    if (exam.startsAt && now.getTime() < exam.startsAt.getTime()) {
      throw new ForbiddenDomainException('Exam has not started yet');
    }

    if (exam.endsAt && now.getTime() > exam.endsAt.getTime()) {
      throw new ForbiddenDomainException('Exam time window has ended');
    }

    const durationMs = exam.durationMinutes * 60 * 1000;
    let expiresAt = new Date(now.getTime() + durationMs);
    if (exam.endsAt && exam.endsAt.getTime() < expiresAt.getTime()) {
      expiresAt = exam.endsAt;
    }

    const attempt = await this.attemptRepository.createOrResumeAttemptAtomic({
      examId: exam.id,
      studentId,
      startedAt: now,
      expiresAt,
      maxAttempts: exam.maxAttempts,
    });

    if (!attempt) {
      throw new ConflictDomainException('Maximum number of attempts reached for this exam');
    }

    const session = await this.attemptRepository.getAttemptSession(attempt.id, now);
    if (!session) {
      throw new NotFoundDomainException('Attempt session could not be loaded');
    }

    return session;
  }
}
