import { Injectable } from '@nestjs/common';
import {
  type EnrolledStudent,
  Enrollment,
} from '../../domain/entities/enrollment.entity.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { EnrollmentRepository } from '../../domain/interfaces/enrollment.repository.js';
import type { Enrollment as PrismaEnrollment } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import { isPrismaErrorCode } from './prisma-error.helper.js';

@Injectable()
export class PrismaEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByCourseAndStudent(courseId: number, studentId: number): Promise<Enrollment | null> {
    const record = await this.prisma.enrollment.findUnique({
      where: { courseId_studentId: { courseId, studentId } },
    });
    return record ? this.toDomain(record) : null;
  }

  async listStudentsByCourse(courseId: number): Promise<EnrolledStudent[]> {
    const records = await this.prisma.enrollment.findMany({
      where: { courseId },
      include: {
        student: {
          select: { id: true, fullName: true, email: true },
        },
        group: {
          select: { id: true, name: true },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });

    return records.map((record) => ({
      enrollmentId: record.id,
      studentId: record.student.id,
      fullName: record.student.fullName,
      email: record.student.email,
      groupId: record.group?.id ?? null,
      groupName: record.group?.name ?? null,
      enrolledAt: record.enrolledAt,
    }));
  }

  async enroll(courseId: number, studentId: number): Promise<Enrollment> {
    try {
      const record = await this.prisma.enrollment.create({
        data: { courseId, studentId },
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictDomainException('Student is already enrolled in this course');
      }
      throw error;
    }
  }

  async assignGroup(courseId: number, studentId: number, groupId: number | null): Promise<Enrollment> {
    try {
      const record = await this.prisma.enrollment.update({
        where: { courseId_studentId: { courseId, studentId } },
        data: { groupId },
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Student is not enrolled in this course');
      }
      if (isPrismaErrorCode(error, 'P2003')) {
        throw new BadRequestDomainException('Group does not belong to this course');
      }
      throw error;
    }
  }

  async unenroll(courseId: number, studentId: number): Promise<void> {
    try {
      await this.prisma.enrollment.delete({
        where: { courseId_studentId: { courseId, studentId } },
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Student is not enrolled in this course');
      }
      throw error;
    }
  }

  private toDomain(record: PrismaEnrollment): Enrollment {
    return new Enrollment({
      id: record.id,
      courseId: record.courseId,
      studentId: record.studentId,
      groupId: record.groupId,
      enrolledAt: record.enrolledAt,
    });
  }
}
