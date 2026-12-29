import { Injectable } from '@nestjs/common';
import { Question, type QuestionChoiceProps } from '../../domain/entities/question.entity.js';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type {
  CreateQuestionInput,
  QuestionFilter,
  QuestionRepository,
  UpdateQuestionInput,
} from '../../domain/interfaces/question.repository.js';
import { PrismaService } from '../database/prisma.service.js';
import { isPrismaErrorCode } from './prisma-error.helper.js';

@Injectable()
export class PrismaQuestionRepository implements QuestionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Question | null> {
    const record = await this.prisma.question.findUnique({
      where: { id },
      include: { choices: { orderBy: { position: 'asc' } } },
    });
    return record ? this.toDomain(record) : null;
  }

  async list(filter: QuestionFilter) {
    const records = await this.prisma.question.findMany({
      where: {
        ...(filter.courseId ? { courseId: filter.courseId } : {}),
        ...(filter.instructorId ? { course: { instructorId: filter.instructorId } } : {}),
        ...(filter.search?.trim()
          ? { text: { contains: filter.search.trim(), mode: 'insensitive' } }
          : {}),
      },
      include: { _count: { select: { choices: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return records.map((record) => ({
      id: record.id,
      courseId: record.courseId,
      createdById: record.createdById,
      text: record.text,
      points: record.points,
      choicesCount: record._count.choices,
      choices: [],
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }));
  }

  async create(data: CreateQuestionInput): Promise<Question> {
    try {
      const record = await this.prisma.$transaction(async (tx) => {
        const question = await tx.question.create({
          data: {
            courseId: data.courseId,
            createdById: data.createdById,
            text: data.text,
            points: data.points,
            choices: {
              create: data.choices.map((choice) => ({
                text: choice.text,
                isCorrect: choice.isCorrect,
                position: choice.position,
              })),
            },
          },
          include: { choices: { orderBy: { position: 'asc' } } },
        });
        return question;
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictDomainException('Question choices must have unique positions');
      }
      throw error;
    }
  }

  async update(id: number, data: UpdateQuestionInput): Promise<Question> {
    try {
      const record = await this.prisma.$transaction(async (tx) => {
        if (data.choices) {
          await tx.choice.deleteMany({ where: { questionId: id } });
        }
        return tx.question.update({
          where: { id },
          data: {
            ...(data.text === undefined ? {} : { text: data.text }),
            ...(data.points === undefined ? {} : { points: data.points }),
            ...(data.choices
              ? {
                  choices: {
                    create: data.choices.map((choice) => ({
                      text: choice.text,
                      isCorrect: choice.isCorrect,
                      position: choice.position,
                    })),
                  },
                }
              : {}),
          },
          include: { choices: { orderBy: { position: 'asc' } } },
        });
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictDomainException('Question choices must have unique positions');
      }
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Question not found');
      }
      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.prisma.question.delete({ where: { id } });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2003')) {
        throw new ConflictDomainException('Question is linked to existing assessment data');
      }
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Question not found');
      }
      throw error;
    }
  }

  async getProtection(id: number) {
    const record = await this.prisma.question.findUnique({
      where: { id },
      select: {
        _count: {
          select: {
            answers: true,
            examLinks: { where: { exam: { status: 'PUBLISHED' } } },
          },
        },
      },
    });
    if (!record) {
      throw new NotFoundDomainException('Question not found');
    }
    return {
      publishedExamCount: record._count.examLinks,
      answerCount: record._count.answers,
    };
  }

  private toDomain(record: {
    id: number;
    courseId: number;
    createdById: number;
    text: string;
    points: number;
    createdAt: Date;
    updatedAt: Date;
    choices: Array<{ id: number; text: string; isCorrect: boolean; position: number }>;
  }) {
    const choices: QuestionChoiceProps[] = record.choices.map((choice) => ({
      id: choice.id,
      text: choice.text,
      isCorrect: choice.isCorrect,
      position: choice.position,
    }));
    return new Question({ ...record, choices });
  }
}
