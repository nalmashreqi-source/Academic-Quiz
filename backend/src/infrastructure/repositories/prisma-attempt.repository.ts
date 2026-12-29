import { Injectable } from '@nestjs/common';
import {
  Attempt,
  AttemptStatus,
  ExamStatus,
  type AttemptSessionView,
  type ExamSummaryForStudent,
} from '../../domain/entities/attempt.entity.js';
import type {
  AttemptRepository,
  CreateAttemptInput,
  ExamAccessRecord,
  MonitoredAttemptRecord,
  SaveAnswerInput,
  SavedAnswerRecord,
} from '../../domain/interfaces/attempt.repository.js';
import {
  AttemptStatus as PrismaAttemptStatus,
  type Attempt as PrismaAttempt,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaAttemptRepository implements AttemptRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAvailableExamsForStudent(studentId: number): Promise<ExamSummaryForStudent[]> {
    const now = new Date();
    const exams = await this.prisma.exam.findMany({
      where: {
        status: 'PUBLISHED',
        course: {
          enrollments: {
            some: { studentId },
          },
        },
      },
      include: {
        course: {
          select: {
            id: true,
            code: true,
            title: true,
          },
        },
        _count: {
          select: { examQuestions: true },
        },
        attempts: {
          where: { studentId },
          orderBy: { startedAt: 'desc' },
        },
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });

    return exams.map((exam) => {
      const attemptsUsed = exam.attempts.length;
      const activeAttempt =
        exam.attempts.find(
          (a) => a.status === PrismaAttemptStatus.IN_PROGRESS && a.expiresAt.getTime() > now.getTime(),
        ) ?? null;

      let canStart = true;
      let unavailableReason: string | null = null;

      if (activeAttempt) {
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
        courseId: exam.course.id,
        courseCode: exam.course.code,
        courseTitle: exam.course.title,
        title: exam.title,
        description: exam.description,
        code: exam.code,
        durationMinutes: exam.durationMinutes,
        totalPoints: exam.totalPoints,
        questionCount: exam._count.examQuestions,
        status: exam.status as ExamStatus,
        startsAt: exam.startsAt,
        endsAt: exam.endsAt,
        maxAttempts: exam.maxAttempts,
        showResultsImmediately: exam.showResultsImmediately,
        attemptsUsed,
        activeAttemptId: activeAttempt ? activeAttempt.id : null,
        canStart,
        unavailableReason,
      };
    });
  }

  async findExamForStudentByCode(code: string, studentId: number): Promise<ExamAccessRecord | null> {
    const exam = await this.prisma.exam.findFirst({
      where: {
        code: {
          equals: code.trim(),
          mode: 'insensitive',
        },
      },
      include: {
        course: {
          select: {
            id: true,
            code: true,
            title: true,
            instructorId: true,
            enrollments: {
              where: { studentId },
              select: { id: true },
            },
          },
        },
        _count: {
          select: { examQuestions: true },
        },
      },
    });

    if (!exam) {
      return null;
    }

    if (exam.course.enrollments.length === 0) {
      return null;
    }

    return {
      id: exam.id,
      courseId: exam.course.id,
      courseCode: exam.course.code,
      courseTitle: exam.course.title,
      instructorId: exam.course.instructorId,
      title: exam.title,
      description: exam.description,
      code: exam.code,
      durationMinutes: exam.durationMinutes,
      totalPoints: exam.totalPoints,
      questionCount: exam._count.examQuestions,
      status: exam.status,
      startsAt: exam.startsAt,
      endsAt: exam.endsAt,
      maxAttempts: exam.maxAttempts,
      showResultsImmediately: exam.showResultsImmediately,
    };
  }

  async findExamForStudentById(examId: number, studentId: number): Promise<ExamAccessRecord | null> {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: {
          select: {
            id: true,
            code: true,
            title: true,
            instructorId: true,
            enrollments: {
              where: { studentId },
              select: { id: true },
            },
          },
        },
        _count: {
          select: { examQuestions: true },
        },
      },
    });

    if (!exam || exam.course.enrollments.length === 0) {
      return null;
    }

    return {
      id: exam.id,
      courseId: exam.course.id,
      courseCode: exam.course.code,
      courseTitle: exam.course.title,
      instructorId: exam.course.instructorId,
      title: exam.title,
      description: exam.description,
      code: exam.code,
      durationMinutes: exam.durationMinutes,
      totalPoints: exam.totalPoints,
      questionCount: exam._count.examQuestions,
      status: exam.status,
      startsAt: exam.startsAt,
      endsAt: exam.endsAt,
      maxAttempts: exam.maxAttempts,
      showResultsImmediately: exam.showResultsImmediately,
    };
  }

  async countStudentAttempts(examId: number, studentId: number): Promise<number> {
    return this.prisma.attempt.count({
      where: { examId, studentId },
    });
  }

  async findActiveAttempt(examId: number, studentId: number): Promise<Attempt | null> {
    const record = await this.prisma.attempt.findFirst({
      where: {
        examId,
        studentId,
        status: PrismaAttemptStatus.IN_PROGRESS,
      },
      orderBy: { startedAt: 'desc' },
    });
    return record ? this.toDomain(record) : null;
  }

  async findAttemptById(attemptId: number): Promise<Attempt | null> {
    const record = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
    });
    return record ? this.toDomain(record) : null;
  }

  async createAttempt(input: CreateAttemptInput): Promise<Attempt> {
    const record = await this.prisma.attempt.create({
      data: {
        examId: input.examId,
        studentId: input.studentId,
        status: PrismaAttemptStatus.IN_PROGRESS,
        startedAt: input.startedAt,
        expiresAt: input.expiresAt,
      },
    });
    return this.toDomain(record);
  }

  async getAttemptSession(attemptId: number, now: Date): Promise<AttemptSessionView | null> {
    const record = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        answers: true,
        exam: {
          include: {
            course: { select: { title: true } },
            examQuestions: {
              orderBy: { position: 'asc' },
              include: {
                question: {
                  include: {
                    choices: {
                      orderBy: { position: 'asc' },
                      select: {
                        id: true,
                        text: true,
                        position: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!record) {
      return null;
    }

    const answerMap = new Map<number, number>();
    for (const ans of record.answers) {
      answerMap.set(ans.questionId, ans.choiceId);
    }

    const remainingMs = Math.max(0, record.expiresAt.getTime() - now.getTime());

    return {
      attempt: this.toDomain(record),
      examTitle: record.exam.title,
      courseTitle: record.exam.course.title,
      durationMinutes: record.exam.durationMinutes,
      totalPoints: record.exam.totalPoints,
      serverNow: now,
      remainingSeconds: Math.floor(remainingMs / 1000),
      questions: record.exam.examQuestions.map((eq) => ({
        questionId: eq.questionId,
        position: eq.position,
        points: eq.points,
        text: eq.question.text,
        choices: eq.question.choices.map((c) => ({
          id: c.id,
          text: c.text,
          position: c.position,
        })),
        selectedChoiceId: answerMap.get(eq.questionId) ?? null,
      })),
    };
  }

  async isQuestionInExam(examId: number, questionId: number): Promise<boolean> {
    const link = await this.prisma.examQuestion.findUnique({
      where: {
        examId_questionId: { examId, questionId },
      },
    });
    return Boolean(link);
  }

  async isChoiceInQuestion(questionId: number, choiceId: number): Promise<boolean> {
    const choice = await this.prisma.choice.findFirst({
      where: { id: choiceId, questionId },
    });
    return Boolean(choice);
  }

  async upsertAnswer(input: SaveAnswerInput): Promise<SavedAnswerRecord> {
    const record = await this.prisma.answer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: input.attemptId,
          questionId: input.questionId,
        },
      },
      create: {
        attemptId: input.attemptId,
        questionId: input.questionId,
        choiceId: input.choiceId,
      },
      update: {
        choiceId: input.choiceId,
      },
    });

    return {
      id: record.id,
      attemptId: record.attemptId,
      questionId: record.questionId,
      choiceId: record.choiceId,
      updatedAt: record.updatedAt,
    };
  }

  async submitAndGradeAttempt(
    attemptId: number,
    submittedAt: Date,
    status: AttemptStatus.SUBMITTED | AttemptStatus.EXPIRED,
    publishImmediately: boolean,
  ): Promise<{ score: number; maxScore: number; isPublished: boolean }> {
    return this.prisma.$transaction(async (tx) => {
      const attempt = await tx.attempt.findUniqueOrThrow({
        where: { id: attemptId },
        include: {
          answers: {
            include: {
              choice: { select: { isCorrect: true } },
            },
          },
          exam: {
            include: {
              examQuestions: {
                select: { questionId: true, points: true },
              },
            },
          },
        },
      });

      const pointsByQuestion = new Map<number, number>();
      let computedMaxScore = 0;
      for (const eq of attempt.exam.examQuestions) {
        pointsByQuestion.set(eq.questionId, eq.points);
        computedMaxScore += eq.points;
      }

      const maxScore = attempt.exam.totalPoints > 0 ? attempt.exam.totalPoints : computedMaxScore;
      let score = 0;

      for (const ans of attempt.answers) {
        if (ans.choice.isCorrect) {
          score += pointsByQuestion.get(ans.questionId) ?? 0;
        }
      }

      await tx.attempt.update({
        where: { id: attemptId },
        data: {
          status: status as PrismaAttemptStatus,
          submittedAt,
        },
      });

      const result = await tx.result.upsert({
        where: { attemptId },
        create: {
          attemptId,
          score,
          maxScore,
          isPublished: publishImmediately,
          publishedAt: publishImmediately ? submittedAt : null,
        },
        update: {
          score,
          maxScore,
        },
      });

      return {
        score: result.score,
        maxScore: result.maxScore,
        isPublished: result.isPublished,
      };
    });
  }

  async listExamAttemptsForMonitoring(examId: number) {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: { select: { instructorId: true } },
        _count: { select: { examQuestions: true } },
        attempts: {
          include: {
            student: { select: { id: true, fullName: true, email: true } },
            _count: { select: { answers: true } },
            result: { select: { score: true, maxScore: true } },
          },
          orderBy: { startedAt: 'desc' },
        },
      },
    });

    if (!exam) {
      return null;
    }

    const mappedAttempts: MonitoredAttemptRecord[] = exam.attempts.map((a) => ({
      attemptId: a.id,
      studentId: a.student.id,
      studentName: a.student.fullName,
      studentEmail: a.student.email,
      status: a.status as AttemptStatus,
      startedAt: a.startedAt,
      expiresAt: a.expiresAt,
      submittedAt: a.submittedAt,
      answeredCount: a._count.answers,
      totalQuestions: exam._count.examQuestions,
      score: a.result?.score ?? null,
      maxScore: a.result?.maxScore ?? null,
    }));

    return {
      examId: exam.id,
      examTitle: exam.title,
      instructorId: exam.course.instructorId,
      status: exam.status,
      durationMinutes: exam.durationMinutes,
      totalQuestions: exam._count.examQuestions,
      attempts: mappedAttempts,
    };
  }

  private toDomain(record: PrismaAttempt): Attempt {
    return new Attempt({
      id: record.id,
      examId: record.examId,
      studentId: record.studentId,
      status: record.status as AttemptStatus,
      startedAt: record.startedAt,
      expiresAt: record.expiresAt,
      submittedAt: record.submittedAt,
    });
  }
}
