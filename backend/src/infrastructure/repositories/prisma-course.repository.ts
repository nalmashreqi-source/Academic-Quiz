import { Injectable } from '@nestjs/common';
import { Course } from '../../domain/entities/course.entity.js';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type {
  CourseAssessmentDependencies,
  CourseRepository,
  CreateCourseInput,
  UpdateCourseInput,
} from '../../domain/interfaces/course.repository.js';
import type { Course as PrismaCourse } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import { isPrismaErrorCode } from './prisma-error.helper.js';

@Injectable()
export class PrismaCourseRepository implements CourseRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Course | null> {
    const record = await this.prisma.course.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByCode(code: string): Promise<Course | null> {
    const record = await this.prisma.course.findUnique({ where: { code } });
    return record ? this.toDomain(record) : null;
  }

  async findAll(): Promise<Course[]> {
    const records = await this.prisma.course.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async findByInstructor(instructorId: number): Promise<Course[]> {
    const records = await this.prisma.course.findMany({
      where: { instructorId },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async findByStudent(studentId: number): Promise<Course[]> {
    const records = await this.prisma.course.findMany({
      where: { enrollments: { some: { studentId } } },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async countAssessmentDependencies(
    courseId: number,
  ): Promise<CourseAssessmentDependencies> {
    const [courseCounts, attemptsCount] = await Promise.all([
      this.prisma.course.findUnique({
        where: { id: courseId },
        select: {
          _count: {
            select: {
              exams: true,
              questions: true,
            },
          },
        },
      }),
      this.prisma.attempt.count({
        where: { exam: { courseId } },
      }),
    ]);

    if (!courseCounts) {
      throw new NotFoundDomainException('Course not found');
    }

    return {
      examsCount: courseCounts._count.exams,
      questionsCount: courseCounts._count.questions,
      attemptsCount,
    };
  }

  async create(data: CreateCourseInput): Promise<Course> {
    try {
      const record = await this.prisma.course.create({
        data: {
          code: data.code,
          title: data.title,
          description: data.description,
          instructorId: data.instructorId,
        },
      });

      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictDomainException(
          `Course code "${data.code}" is already in use`,
        );
      }

      throw error;
    }
  }

  async update(id: number, data: UpdateCourseInput): Promise<Course> {
    try {
      const record = await this.prisma.course.update({
        where: { id },
        data,
      });

      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        const message = data.code
          ? `Course code "${data.code}" is already in use`
          : 'Course code is already in use';

        throw new ConflictDomainException(message);
      }

      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Course not found');
      }

      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.prisma.course.delete({
        where: { id },
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2003')) {
        throw new ConflictDomainException(
          'Cannot delete course while related records still exist',
        );
      }

      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Course not found');
      }

      throw error;
    }
  }

  async deleteIfNoAssessments(id: number): Promise<void> {
    try {
      await this.prisma.$transaction(
        async (tx) => {
          // Lock the Course row to prevent concurrent deletion
          // and assessment creation from causing data loss.
          const lockedRows = await tx.$queryRaw<Array<{ id: number }>>`
            SELECT id FROM "Course"
            WHERE id = ${id}
            FOR UPDATE
          `;

          if (lockedRows.length === 0) {
            throw new NotFoundDomainException('Course not found');
          }

          const examsCount = await tx.exam.count({
            where: { courseId: id },
          });

          const questionsCount = await tx.question.count({
            where: { courseId: id },
          });

          const attemptsCount = await tx.attempt.count({
            where: { exam: { courseId: id } },
          });

          if (
            examsCount > 0 ||
            questionsCount > 0 ||
            attemptsCount > 0
          ) {
            throw new ConflictDomainException(
              `Cannot delete course while it has ${examsCount} exam(s), ${questionsCount} question(s), and ${attemptsCount} attempt(s)`,
            );
          }

          await tx.course.delete({
            where: { id },
          });
        },
        {
          isolationLevel: 'ReadCommitted',
        },
      );
    } catch (error) {
      if (
        error instanceof ConflictDomainException ||
        error instanceof NotFoundDomainException
      ) {
        throw error;
      }

      if (isPrismaErrorCode(error, 'P2003')) {
        throw new ConflictDomainException(
          'Cannot delete course while related records still exist',
        );
      }

      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Course not found');
      }

      throw error;
    }
  }

  private toDomain(record: PrismaCourse): Course {
    return new Course({
      id: record.id,
      code: record.code,
      title: record.title,
      description: record.description,
      instructorId: record.instructorId,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}