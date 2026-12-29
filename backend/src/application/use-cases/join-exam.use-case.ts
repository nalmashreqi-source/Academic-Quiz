import { Inject, Injectable } from '@nestjs/common';
import {
  AttemptStatus,
  ExamStatus,
  type ExamSummaryForStudent,
} from '../../domain/entities/attempt.entity.js';
import {
  BadRequestDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
  type ExamAccessRecord,
} from '../../domain/interfaces/attempt.repository.js';
import { ExamEligibilityService } from '../services/exam-eligibility.service.js';

export interface JoinExamInput {
  studentId: number;
  code?: string;
  examId?: number;
}

@Injectable()
export class JoinExamUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
    private readonly examEligibilityService: ExamEligibilityService,
  ) {}

  async execute(input: JoinExamInput): Promise<ExamSummaryForStudent> {
    if (!input.code && !input.examId) {
      throw new BadRequestDomainException('Exam code or examId is required');
    }

    const exam: ExamAccessRecord | null = input.code
      ? await this.attemptRepository.findExamByCode(input.code)
      : await this.attemptRepository.findExamById(input.examId!);

    if (!exam) {
      throw new NotFoundDomainException('Exam not found');
    }

    await this.examEligibilityService.assertEligible({
      courseId: exam.courseId,
      studentId: input.studentId,
      examGroupId: exam.groupId,
    });

    if (exam.status !== ExamStatus.PUBLISHED) {
      throw new ForbiddenDomainException('This exam is not currently published');
    }

    const now = new Date();
    const attemptsUsed = await this.attemptRepository.countStudentAttempts(exam.id, input.studentId);
    const activeAttempt = await this.attemptRepository.findActiveAttempt(exam.id, input.studentId);

    const hasValidActiveAttempt =
      activeAttempt !== null &&
      activeAttempt.status === AttemptStatus.IN_PROGRESS &&
      activeAttempt.expiresAt.getTime() > now.getTime();

    let canStart = true;
    let unavailableReason: string | null = null;

    if (hasValidActiveAttempt) {
      canStart = true;
    } else if (exam.startsAt && now.getTime() < exam.startsAt.getTime()) {
      canStart = false;
      unavailableReason = 'Exam has not started yet';
    } else if (exam.endsAt && now.getTime() > exam.endsAt.getTime()) {
      canStart = false;
      unavailableReason = 'Exam time window has ended';
    } else if (attemptsUsed >= exam.maxAttempts) {
      canStart = false;
      unavailableReason = 'Maximum number of attempts reached';
    }

    return {
      id: exam.id,
      courseId: exam.courseId,
      courseCode: exam.courseCode,
      courseTitle: exam.courseTitle,
      title: exam.title,
      description: exam.description,
      code: exam.code,
      durationMinutes: exam.durationMinutes,
      totalPoints: exam.totalPoints,
      questionCount: exam.questionCount,
      status: exam.status as ExamStatus,
      startsAt: exam.startsAt,
      endsAt: exam.endsAt,
      maxAttempts: exam.maxAttempts,
      showResultsImmediately: exam.showResultsImmediately,
      attemptsUsed,
      activeAttemptId: hasValidActiveAttempt ? activeAttempt.id : null,
      canStart,
      unavailableReason,
    };
  }
}
