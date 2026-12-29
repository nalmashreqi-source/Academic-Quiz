import { Inject, Injectable } from '@nestjs/common';
import type { Enrollment } from '../../domain/entities/enrollment.entity.js';
import { ForbiddenDomainException } from '../../domain/exceptions/domain.exception.js';
import {
  ENROLLMENT_REPOSITORY,
  type EnrollmentRepository,
} from '../../domain/interfaces/enrollment.repository.js';
import {
  GROUP_REPOSITORY,
  type GroupRepository,
} from '../../domain/interfaces/group.repository.js';

export interface ExamEligibilityInput {
  courseId: number;
  studentId: number;
  examGroupId: number | null;
}

export type ExamEligibilityReason =
  | 'ELIGIBLE'
  | 'NOT_ENROLLED'
  | 'WRONG_GROUP'
  | 'GROUP_MISMATCH';

export interface ExamEligibilityResult {
  eligible: boolean;
  reason: ExamEligibilityReason;
  enrollmentId?: number;
  studentGroupId?: number | null;
}

const INELIGIBLE_MESSAGES: Record<Exclude<ExamEligibilityReason, 'ELIGIBLE'>, string> = {
  NOT_ENROLLED: 'Student is not enrolled in this course',
  WRONG_GROUP: 'Student does not belong to the group required for this exam',
  GROUP_MISMATCH: 'Exam group does not belong to the specified course',
};

@Injectable()
export class ExamEligibilityService {
  constructor(
    @Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository,
    @Inject(GROUP_REPOSITORY) private readonly groups: GroupRepository,
  ) {}

  async checkEligibility(input: ExamEligibilityInput): Promise<ExamEligibilityResult> {
    const evaluation = await this.evaluate(input);
    return evaluation.result;
  }

  async assertEligible(input: ExamEligibilityInput): Promise<Enrollment> {
    const { result, enrollment } = await this.evaluate(input);
    if (!result.eligible && result.reason !== 'ELIGIBLE') {
      throw new ForbiddenDomainException(INELIGIBLE_MESSAGES[result.reason]);
    }
    if (!enrollment) {
      throw new ForbiddenDomainException(INELIGIBLE_MESSAGES.NOT_ENROLLED);
    }
    return enrollment;
  }

  private async evaluate(
    input: ExamEligibilityInput,
  ): Promise<{ result: ExamEligibilityResult; enrollment: Enrollment | null }> {
    if (input.examGroupId !== null) {
      // Fail closed if examGroupId is invalid or belongs to a different course.
      if (
        typeof input.examGroupId !== 'number' ||
        !Number.isInteger(input.examGroupId) ||
        input.examGroupId <= 0
      ) {
        return { result: { eligible: false, reason: 'GROUP_MISMATCH' }, enrollment: null };
      }
      const group = await this.groups.findByCourseAndId(input.courseId, input.examGroupId);
      if (!group) {
        return { result: { eligible: false, reason: 'GROUP_MISMATCH' }, enrollment: null };
      }
    }

    const enrollment = await this.enrollments.findByCourseAndStudent(
      input.courseId,
      input.studentId,
    );
    if (!enrollment) {
      return { result: { eligible: false, reason: 'NOT_ENROLLED' }, enrollment: null };
    }

    if (input.examGroupId !== null && enrollment.groupId !== input.examGroupId) {
      return {
        result: {
          eligible: false,
          reason: 'WRONG_GROUP',
          enrollmentId: enrollment.id,
          studentGroupId: enrollment.groupId,
        },
        enrollment,
      };
    }

    return {
      result: {
        eligible: true,
        reason: 'ELIGIBLE',
        enrollmentId: enrollment.id,
        studentGroupId: enrollment.groupId,
      },
      enrollment,
    };
  }
}
