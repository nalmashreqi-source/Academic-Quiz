import { Inject, Injectable } from '@nestjs/common';
import { AttemptStatus } from '../../domain/entities/attempt.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
  type MonitoredAttemptRecord,
} from '../../domain/interfaces/attempt.repository.js';

export interface ExamMonitoringSummary {
  examId: number;
  examTitle: string;
  status: string;
  durationMinutes: number;
  totalQuestions: number;
  counts: {
    total: number;
    inProgress: number;
    submitted: number;
    expired: number;
  };
  attempts: MonitoredAttemptRecord[];
}

@Injectable()
export class MonitorExamUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
  ) {}

  async execute(
    examId: number,
    actorId: number,
    actorRole: UserRole,
  ): Promise<ExamMonitoringSummary> {
    const initial = await this.attemptRepository.listExamAttemptsForMonitoring(examId);
    if (!initial) {
      throw new NotFoundDomainException('Exam not found');
    }

    if (actorRole !== UserRole.ADMIN && initial.instructorId !== actorId) {
      throw new ForbiddenDomainException('You do not have permission to monitor this exam');
    }

    const now = new Date();
    const exam = await this.attemptRepository.findExamById(examId);
    let closedAnyExpired = false;

    for (const att of initial.attempts) {
      if (
        att.status === AttemptStatus.IN_PROGRESS &&
        now.getTime() > new Date(att.expiresAt).getTime()
      ) {
        await this.attemptRepository.submitAndGradeAttempt(
          att.attemptId,
          new Date(att.expiresAt),
          AttemptStatus.EXPIRED,
          exam?.showResultsImmediately ?? false,
        );
        closedAnyExpired = true;
      }
    }

    const refreshed = closedAnyExpired
      ? ((await this.attemptRepository.listExamAttemptsForMonitoring(examId)) ?? initial)
      : initial;

    let inProgress = 0;
    let submitted = 0;
    let expired = 0;

    for (const att of refreshed.attempts) {
      if (att.status === AttemptStatus.IN_PROGRESS) inProgress += 1;
      else if (att.status === AttemptStatus.SUBMITTED) submitted += 1;
      else if (att.status === AttemptStatus.EXPIRED) expired += 1;
    }

    return {
      examId: refreshed.examId,
      examTitle: refreshed.examTitle,
      status: refreshed.status,
      durationMinutes: refreshed.durationMinutes,
      totalQuestions: refreshed.totalQuestions,
      counts: {
        total: refreshed.attempts.length,
        inProgress,
        submitted,
        expired,
      },
      attempts: refreshed.attempts,
    };
  }
}
