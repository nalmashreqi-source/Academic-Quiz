import { Inject, Injectable } from '@nestjs/common';
import {
  AttemptStatus,
  ExamStatus,
  type ExamSummaryForStudent,
} from '../../domain/entities/attempt.entity.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
} from '../../domain/interfaces/attempt.repository.js';
import { ExamEligibilityService } from '../services/exam-eligibility.service.js';

@Injectable()
export class ListAvailableExamsUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
    private readonly examEligibilityService: ExamEligibilityService,
  ) {}

  async execute(studentId: number): Promise<ExamSummaryForStudent[]> {
    const now = new Date();
    const candidates = await this.attemptRepository.findCandidateExamsForStudent(studentId);
    const availableExams: ExamSummaryForStudent[] = [];

    for (const exam of candidates) {
      const eligibility = await this.examEligibilityService.checkEligibility({
        courseId: exam.courseId,
        studentId,
        examGroupId: exam.groupId,
      });

      if (!eligibility.eligible) {
        continue;
      }

      const attemptsUsed = await this.attemptRepository.countStudentAttempts(exam.id, studentId);
      const activeAttempt = await this.attemptRepository.findActiveAttempt(exam.id, studentId);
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

      availableExams.push({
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
      });
    }

    return availableExams;
  }
}
