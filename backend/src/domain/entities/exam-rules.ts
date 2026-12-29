import { BadRequestDomainException, ConflictDomainException } from '../exceptions/domain.exception.js';
import type { ExamDraftData, ExamDraftInput, ExamQuestionInput, ExamView } from './exam.entity.js';

export function assertDraft(exam: Pick<ExamView, 'status'>) {
  if (exam.status !== 'DRAFT') throw new ConflictDomainException('يمكن تعديل المسودة فقط.');
}

export function normalizeDraft(input: ExamDraftInput, current?: ExamView): ExamDraftData {
  const title = input.title.trim();
  if (!title || title.length > 160) throw new BadRequestDomainException('العنوان مطلوب وبحد أقصى 160 حرفًا.');
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 1 || input.durationMinutes > 1440) {
    throw new BadRequestDomainException('مدة الاختبار يجب أن تكون بين دقيقة و1440 دقيقة.');
  }
  const readDate = (value: string | null | undefined, old: Date | null | undefined) => {
    if (value === undefined) return old ?? null;
    if (value === null) return null;
    if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) throw new BadRequestDomainException('استخدم تاريخًا ووقتًا بصيغة ISO مع المنطقة الزمنية.');
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) throw new BadRequestDomainException('التاريخ غير صالح.');
    return date;
  };
  const startsAt = readDate(input.startsAt, current?.startsAt);
  const endsAt = readDate(input.endsAt, current?.endsAt);
  if (!!startsAt !== !!endsAt) throw new BadRequestDomainException('حدد بداية ونهاية الاختبار معًا.');
  if (startsAt && endsAt && (endsAt.getTime() - startsAt.getTime()) < input.durationMinutes * 60000) {
    throw new BadRequestDomainException('يجب أن تكون نافذة الإتاحة مساوية لمدة الاختبار أو أطول.');
  }
  const maxAttempts = input.maxAttempts ?? current?.maxAttempts ?? 1;
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100) {
    throw new BadRequestDomainException('عدد المحاولات يجب أن يكون بين 1 و100.');
  }
  const description = input.description === undefined ? current?.description ?? null : input.description?.trim() || null;
  if (description && description.length > 2000) throw new BadRequestDomainException('التعليمات طويلة جدًا.');
  return {
    title, description, durationMinutes: input.durationMinutes,
    groupId: input.groupId === undefined ? current?.groupId ?? null : input.groupId,
    startsAt, endsAt, maxAttempts,
    showResultsImmediately: input.showResultsImmediately ?? current?.showResultsImmediately ?? false,
  };
}

export function questionTotal(questions: ExamQuestionInput[], eligibleIds: ReadonlySet<number>) {
  if (questions.length > 200) throw new BadRequestDomainException('الحد الأقصى 200 سؤال للاختبار.');
  const seen = new Set<number>();
  let total = 0;
  for (const item of questions) {
    if (!Number.isSafeInteger(item.questionId) || item.questionId < 1 || !eligibleIds.has(item.questionId)) {
      throw new BadRequestDomainException('يوجد سؤال غير صالح أو خارج المقرر.');
    }
    if (seen.has(item.questionId)) throw new BadRequestDomainException('لا يمكن تكرار السؤال.');
    if (!Number.isInteger(item.points) || item.points < 1 || item.points > 10000) {
      throw new BadRequestDomainException('درجة السؤال يجب أن تكون عددًا صحيحًا موجبًا حتى 10000.');
    }
    seen.add(item.questionId);
    total += item.points;
  }
  return total;
}

export function assertPublishable(exam: ExamView, now: Date) {
  assertDraft(exam);
  if (!Number.isInteger(exam.durationMinutes) || exam.durationMinutes < 1 || exam.durationMinutes > 1440) throw new BadRequestDomainException('مدة الاختبار غير صالحة.');
  if (!exam.title.trim() || !exam.questions.length) throw new BadRequestDomainException('أضف عنوانًا وسؤالًا صالحًا واحدًا على الأقل قبل النشر.');
  if (!exam.startsAt || !exam.endsAt || exam.endsAt <= now ||
      exam.endsAt.getTime() - exam.startsAt.getTime() < exam.durationMinutes * 60000) {
    throw new BadRequestDomainException('حدد نافذة إتاحة صالحة لم تنتهِ وتكفي لمدة الاختبار.');
  }
}
