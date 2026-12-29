import { Injectable } from '@nestjs/common';
import type {
  ExamResultsOverview,
  StudentAttemptHistoryItem,
  StudentQuestionBreakdown,
  StudentResultView,
} from '../../domain/entities/result.entity.js';
import type { ResultRepository } from '../../domain/interfaces/result.repository.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaResultRepository implements ResultRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAttemptResultForStudent(attemptId: number): Promise<StudentResultView | null> {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        result: true,
        answers: true,
        exam: {
          include: {
            course: { select: { code: true, title: true } },
            examQuestions: {
              orderBy: { position: 'asc' },
              include: {
                question: {
                  include: {
                    choices: { orderBy: { position: 'asc' } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!attempt) {
      return null;
    }

    const isPublished = Boolean(attempt.result?.isPublished);
    const score = isPublished && attempt.result ? attempt.result.score : null;
    const maxScore = isPublished && attempt.result ? attempt.result.maxScore : null;
    const percentage =
      score !== null && maxScore !== null && maxScore > 0
        ? Math.round((score / maxScore) * 1000) / 10
        : null;

    let breakdown: StudentQuestionBreakdown[] = [];

    if (isPublished) {
      const selectedByQuestion = new Map<number, number>();
      for (const ans of attempt.answers) {
        selectedByQuestion.set(ans.questionId, ans.choiceId);
      }

      breakdown = attempt.exam.examQuestions.map((eq) => {
        const selectedChoiceId = selectedByQuestion.get(eq.questionId) ?? null;
        const selectedChoice =
          eq.question.choices.find((c) => c.id === selectedChoiceId) ?? null;
        const correctChoice = eq.question.choices.find((c) => c.isCorrect) ?? null;
        const isCorrect = Boolean(selectedChoice && selectedChoice.isCorrect);

        return {
          questionId: eq.questionId,
          position: eq.position,
          text: eq.question.text,
          points: eq.points,
          selectedChoiceId,
          selectedChoiceText: selectedChoice ? selectedChoice.text : null,
          correctChoiceId: correctChoice ? correctChoice.id : null,
          correctChoiceText: correctChoice ? correctChoice.text : null,
          isCorrect,
          earnedPoints: isCorrect ? eq.points : 0,
        };
      });
    }

    return {
      attemptId: attempt.id,
      examId: attempt.examId,
      examTitle: attempt.exam.title,
      courseCode: attempt.exam.course.code,
      courseTitle: attempt.exam.course.title,
      studentId: attempt.studentId,
      attemptStatus: attempt.status,
      submittedAt: attempt.submittedAt,
      isPublished,
      publishedAt: attempt.result?.publishedAt ?? null,
      score,
      maxScore,
      percentage,
      breakdown,
    };
  }

  async listStudentAttemptsHistory(studentId: number): Promise<StudentAttemptHistoryItem[]> {
    const attempts = await this.prisma.attempt.findMany({
      where: { studentId },
      include: {
        result: true,
        exam: {
          include: {
            course: { select: { code: true, title: true } },
          },
        },
      },
      orderBy: { startedAt: 'desc' },
    });

    return attempts.map((a) => {
      const isPublished = Boolean(a.result?.isPublished);
      return {
        attemptId: a.id,
        examId: a.examId,
        examTitle: a.exam.title,
        courseCode: a.exam.course.code,
        courseTitle: a.exam.course.title,
        status: a.status,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
        isPublished,
        score: isPublished && a.result ? a.result.score : null,
        maxScore: isPublished && a.result ? a.result.maxScore : null,
      };
    });
  }

  async findExamResultsForInstructor(examId: number): Promise<ExamResultsOverview | null> {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: { select: { code: true, title: true, instructorId: true } },
        attempts: {
          where: {
            result: { isNot: null },
          },
          include: {
            student: { select: { id: true, fullName: true, email: true } },
            result: true,
          },
          orderBy: { submittedAt: 'desc' },
        },
      },
    });

    if (!exam) {
      return null;
    }

    return {
      examId: exam.id,
      examTitle: exam.title,
      courseCode: exam.course.code,
      courseTitle: exam.course.title,
      instructorId: exam.course.instructorId,
      totalPoints: exam.totalPoints,
      showResultsImmediately: exam.showResultsImmediately,
      results: exam.attempts
        .filter((a) => a.result !== null)
        .map((a) => {
          const res = a.result!;
          const percentage =
            res.maxScore > 0 ? Math.round((res.score / res.maxScore) * 1000) / 10 : 0;
          return {
            attemptId: a.id,
            studentId: a.student.id,
            studentName: a.student.fullName,
            studentEmail: a.student.email,
            attemptStatus: a.status,
            submittedAt: a.submittedAt,
            score: res.score,
            maxScore: res.maxScore,
            percentage,
            isPublished: res.isPublished,
            publishedAt: res.publishedAt,
          };
        }),
    };
  }

  async publishResultsForExam(examId: number, publishedAt: Date): Promise<number> {
    const updated = await this.prisma.result.updateMany({
      where: {
        isPublished: false,
        attempt: { examId },
      },
      data: {
        isPublished: true,
        publishedAt,
      },
    });
    return updated.count;
  }
}
