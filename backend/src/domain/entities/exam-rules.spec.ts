import { assertDraft, assertPublishable, normalizeDraft, questionTotal } from './exam-rules.js';
import { displayExamState, type ExamView } from './exam.entity.js';
import { BadRequestDomainException, ConflictDomainException } from '../exceptions/domain.exception.js';

describe('Exams domain rules', () => {
  const now = new Date('2027-01-01T09:00:00Z');
  const before = new Date('2027-01-01T08:00:00Z');
  const after = new Date('2027-01-01T10:00:00Z');
  it('normalizes title with sensible draft defaults', () => {
    expect(normalizeDraft({ title: '  اختبار  ', durationMinutes: 30 })).toEqual({
      title: 'اختبار', description: null, durationMinutes: 30, groupId: null, startsAt: null,
      endsAt: null, maxAttempts: 1, showResultsImmediately: false,
    });
  });
  it('rejects a blank title and invalid duration', () => {
    expect(() => normalizeDraft({ title: ' ', durationMinutes: 30 })).toThrow(BadRequestDomainException);
    expect(() => normalizeDraft({ title: 'Quiz', durationMinutes: 0 })).toThrow(BadRequestDomainException);
    expect(() => normalizeDraft({ title: 'Quiz', durationMinutes: 1.5 })).toThrow(BadRequestDomainException);
  });
  it('requires paired timestamps and adequate scheduling window', () => {
    const input = { title: 'quiz', durationMinutes: 30 };
    expect(() => normalizeDraft({ ...input, startsAt: before.toISOString() })).toThrow(BadRequestDomainException);
    expect(() => normalizeDraft({ ...input, startsAt: after.toISOString(), endsAt: before.toISOString() })).toThrow(BadRequestDomainException);
    expect(() => normalizeDraft({ ...input, startsAt: '2027-01-01T08:00', endsAt: after.toISOString() })).toThrow(BadRequestDomainException);
    expect(normalizeDraft({ ...input, startsAt: before.toISOString(), endsAt: after.toISOString() }).endsAt).toEqual(after);
  });
  it('calculates the points from selected questions and rejects duplicates or invalid questions', () => {
    const valid = new Set([1, 2]);
    expect(questionTotal([{ questionId: 1, points: 3 }, { questionId: 2, points: 7 }], valid)).toBe(10);
    expect(() => questionTotal([{ questionId: 1, points: 3 }, { questionId: 1, points: 2 }], valid)).toThrow(BadRequestDomainException);
    expect(() => questionTotal([{ questionId: 9, points: 3 }], valid)).toThrow(BadRequestDomainException);
    expect(() => questionTotal([{ questionId: 1, points: 0 }], valid)).toThrow(BadRequestDomainException);
  });
  it('derives all supported display states using the server clock', () => {
    expect(displayExamState({ status: 'DRAFT', startsAt: before, endsAt: after }, now)).toBe('DRAFT');
    expect(displayExamState({ status: 'PUBLISHED', startsAt: after, endsAt: new Date('2027-01-01T11:00:00Z') }, now)).toBe('SCHEDULED');
    expect(displayExamState({ status: 'PUBLISHED', startsAt: before, endsAt: after }, now)).toBe('AVAILABLE');
    expect(displayExamState({ status: 'PUBLISHED', startsAt: before, endsAt: now }, now)).toBe('ENDED');
    expect(displayExamState({ status: 'CLOSED', startsAt: before, endsAt: after }, now)).toBe('ENDED');
  });
  it('does not allow modifying already published or closed exams', () => {
    expect(() => assertDraft({ status: 'PUBLISHED' })).toThrow(ConflictDomainException);
    expect(() => assertDraft({ status: 'CLOSED' })).toThrow(ConflictDomainException);
  });
  it('rejects publishing empty or expired exams', () => {
    const exam = {
      title: 'quiz', status: 'DRAFT', durationMinutes: 30, startsAt: before, endsAt: after,
      questions: [{ questionId: 1, position: 1, text: 'Q', points: 1 }],
    } as ExamView;
    expect(() => assertPublishable(exam, now)).not.toThrow();
    expect(() => assertPublishable({ ...exam, questions: [] }, now)).toThrow(BadRequestDomainException);
    expect(() => assertPublishable({ ...exam, endsAt: now }, now)).toThrow(BadRequestDomainException);
  });
});
