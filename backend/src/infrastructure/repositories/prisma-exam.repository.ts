import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { ExamRepository } from '../../domain/interfaces/exam.repository.js';
import type { ExamDraftData, ExamQuestionInput, ExamView } from '../../domain/entities/exam.entity.js';
import { ConflictDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { PrismaService } from '../database/prisma.service.js';

const detail = {
  course: { select: { title: true } },
  group: { select: { name: true } },
  examQuestions: { orderBy: { position: 'asc' as const }, include: { question: { select: { text: true } } } },
} satisfies Prisma.ExamInclude;
type Row = Prisma.ExamGetPayload<{ include: typeof detail }>;

function toView(row: Row): ExamView {
  const { course, group, examQuestions, ...exam } = row;
  return {
    ...exam, courseTitle: course.title, groupName: group?.name ?? null,
    questions: examQuestions.map(q => ({ questionId: q.questionId, points: q.points, position: q.position, text: q.question.text })),
  };
}

class ExamStore implements ExamRepository {
  constructor(protected readonly db: Prisma.TransactionClient) {}
  async list(ownerId: number) {
    const rows = await this.db.exam.findMany({ where: { course: { instructorId: ownerId } }, include: detail, orderBy: { updatedAt: 'desc' } });
    return rows.map(toView);
  }
  async findOwned(ownerId: number, examId: number) {
    const row = await this.db.exam.findFirst({ where: { id: examId, course: { instructorId: ownerId } }, include: detail });
    return row ? toView(row) : null;
  }
  async ownsCourse(ownerId: number, courseId: number) {
    return !!await this.db.course.findFirst({ where: { id: courseId, instructorId: ownerId }, select: { id: true } });
  }
  async groupBelongsToCourse(courseId: number, groupId: number) {
    return !!await this.db.group.findFirst({ where: { id: groupId, courseId }, select: { id: true } });
  }
  async eligibleQuestions(ownerId: number, courseId: number) {
    // Read-only projection specifically for selecting exam questions. No bank CRUD, no answer keys in response.
    const questions = await this.db.question.findMany({
      where: { courseId, course: { instructorId: ownerId } },
      select: { id: true, text: true, points: true, choices: { select: { text: true, isCorrect: true } } },
      orderBy: { id: 'asc' },
    });
    return questions.filter(q => q.text.trim() && q.choices.length >= 2 &&
        q.choices.every(c => c.text.trim()) && q.choices.filter(c => c.isCorrect).length === 1)
      .map(q => ({ id: q.id, text: q.text, points: q.points > 0 && q.points <= 10000 ? q.points : 1 }));
  }
  async create(courseId: number, data: ExamDraftData) {
    return toView(await this.db.exam.create({ data: { courseId, ...data }, include: detail }));
  }
  private async requireOwned(ownerId: number, examId: number) {
    const exam = await this.findOwned(ownerId, examId);
    if (!exam) throw new NotFoundDomainException('الاختبار غير موجود.');
    return exam;
  }
  async updateDraft(ownerId: number, examId: number, data: ExamDraftData) {
    const result = await this.db.exam.updateMany({ where: { id: examId, status: 'DRAFT', course: { instructorId: ownerId } }, data });
    if (!result.count) throw new ConflictDomainException('تغيرت حالة الاختبار، أعد تحميله.');
    return this.requireOwned(ownerId, examId);
  }
  async replaceQuestions(ownerId: number, examId: number, questions: ExamQuestionInput[], totalPoints: number) {
    // The guarded update acquires the row lock before changing question links.
    const result = await this.db.exam.updateMany({ where: { id: examId, status: 'DRAFT', course: { instructorId: ownerId } }, data: { totalPoints } });
    if (!result.count) throw new ConflictDomainException('تغيرت حالة الاختبار، أعد تحميله.');
    await this.db.examQuestion.deleteMany({ where: { examId } });
    if (questions.length) await this.db.examQuestion.createMany({ data: questions.map((q, index) => ({ examId, questionId: q.questionId, points: q.points, position: index + 1 })) });
    return this.requireOwned(ownerId, examId);
  }
  async publish(ownerId: number, examId: number, code: string, now: Date, totalPoints: number) {
    const result = await this.db.exam.updateMany({
      where: { id: examId, status: 'DRAFT', course: { instructorId: ownerId } },
      data: { status: 'PUBLISHED', code, publishedAt: now, totalPoints },
    });
    if (!result.count) throw new ConflictDomainException('تغيرت حالة الاختبار، أعد تحميله.');
    return this.requireOwned(ownerId, examId);
  }
  transaction<T>(operation: (repo: ExamRepository) => Promise<T>): Promise<T> {
    // A transaction-scoped store never starts a nested transaction.
    return operation(this);
  }
}

@Injectable()
export class PrismaExamRepository extends ExamStore {
  constructor(private readonly prisma: PrismaService) { super(prisma); }
  override async transaction<T>(operation: (repo: ExamRepository) => Promise<T>): Promise<T> {
    for (let retry = 0; retry < 3; retry++) {
      try {
        return await this.prisma.$transaction(tx => operation(new ExamStore(tx)), { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === 'P2034' || error.code === 'P2002') {
            if (retry < 2) continue;
            throw new ConflictDomainException('حدث تعارض متزامن. حاول مجددًا.');
          }
          if (error.code === 'P2003' || error.code === 'P2025') throw new ConflictDomainException('تغير المقرر أو أحد الأسئلة أثناء الحفظ. أعد التحميل.');
        }
        throw error;
      }
    }
    throw new ConflictDomainException('تعذر حفظ الاختبار. حاول مجددًا.');
  }
}
