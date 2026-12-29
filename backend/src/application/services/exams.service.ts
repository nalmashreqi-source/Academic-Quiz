import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { EXAM_REPOSITORY, type ExamRepository } from '../../domain/interfaces/exam.repository.js';
import { displayExamState, type ExamDraftInput, type ExamQuestionInput, type ExamView } from '../../domain/entities/exam.entity.js';
import { assertDraft, assertPublishable, normalizeDraft, questionTotal } from '../../domain/entities/exam-rules.js';
import { BadRequestDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';

const present = (exam: ExamView) => ({ ...exam, displayStatus: displayExamState(exam) });

@Injectable()
export class ExamsService {
  constructor(@Inject(EXAM_REPOSITORY) private readonly repo: ExamRepository) {}

  private async owned(repo: ExamRepository, ownerId: number, examId: number) {
    const exam = await repo.findOwned(ownerId, examId);
    if (!exam) throw new NotFoundDomainException('الاختبار غير موجود أو خارج صلاحياتك.');
    return exam;
  }
  private async course(repo: ExamRepository, ownerId: number, courseId: number) {
    if (!await repo.ownsCourse(ownerId, courseId)) throw new NotFoundDomainException('المقرر غير موجود أو خارج صلاحياتك.');
  }
  private async group(repo: ExamRepository, courseId: number, groupId: number | null) {
    if (groupId !== null && !await repo.groupBelongsToCourse(courseId, groupId)) {
      throw new BadRequestDomainException('المجموعة لا تتبع هذا المقرر.');
    }
  }
  async list(ownerId: number) {
    return (await this.repo.list(ownerId)).map(present);
  }
  async get(ownerId: number, examId: number) {
    return present(await this.owned(this.repo, ownerId, examId));
  }
  async eligibleQuestions(ownerId: number, courseId: number) {
    await this.course(this.repo, ownerId, courseId);
    return this.repo.eligibleQuestions(ownerId, courseId);
  }
  async create(ownerId: number, courseId: number, input: ExamDraftInput) {
    return this.repo.transaction(async repo => {
      await this.course(repo, ownerId, courseId);
      const data = normalizeDraft(input);
      await this.group(repo, courseId, data.groupId);
      return present(await repo.create(courseId, data));
    });
  }
  async update(ownerId: number, examId: number, input: Partial<ExamDraftInput>) {
    return this.repo.transaction(async repo => {
      const exam = await this.owned(repo, ownerId, examId);
      assertDraft(exam);
      const data = normalizeDraft({
        ...input, title: input.title ?? exam.title, durationMinutes: input.durationMinutes ?? exam.durationMinutes,
      }, exam);
      await this.group(repo, exam.courseId, data.groupId);
      return present(await repo.updateDraft(ownerId, examId, data));
    });
  }
  async replaceQuestions(ownerId: number, examId: number, questions: ExamQuestionInput[]) {
    return this.repo.transaction(async repo => {
      const exam = await this.owned(repo, ownerId, examId);
      assertDraft(exam);
      const eligible = await repo.eligibleQuestions(ownerId, exam.courseId);
      const total = questionTotal(questions, new Set(eligible.map(q => q.id)));
      return present(await repo.replaceQuestions(ownerId, examId, questions, total));
    });
  }
  async publish(ownerId: number, examId: number) {
    return this.repo.transaction(async repo => {
      const exam = await this.owned(repo, ownerId, examId);
      // Retries are idempotent: a previously published exam retains its join code.
      if (exam.status === 'PUBLISHED' && exam.code) return present(exam);
      const now = new Date();
      assertPublishable(exam, now);
      await this.group(repo, exam.courseId, exam.groupId);
      const eligible = await repo.eligibleQuestions(ownerId, exam.courseId);
      const total = questionTotal(exam.questions, new Set(eligible.map(q => q.id)));
      const code = 'AQ' + randomBytes(5).toString('hex').toUpperCase();
      return present(await repo.publish(ownerId, examId, code, now, total));
    });
  }
}
