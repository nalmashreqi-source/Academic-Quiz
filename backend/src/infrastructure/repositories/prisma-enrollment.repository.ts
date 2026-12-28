import { Injectable } from '@nestjs/common';
import {
  type EnrolledStudent,
  Enrollment,
} from '../../domain/entities/enrollment.entity.js';
import type { EnrollmentRepository } from '../../domain/interfaces/enrollment.repository.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByCourseAndStudent(courseId: number, studentId: number): Promise<Enrollment | null> {
    const record = await this.prisma.enrollment.findUnique({
      where: { courseId_studentId: { courseId, studentId } },
    });
    if (!record) {
      return null;
    }
    return new Enrollment({
      id: record.id,
      courseId: record.courseId,
      studentId: record.studentId,
      enrolledAt: record.enrolledAt,
    });
  }

  async listStudentsByCourse(courseId: number): Promise<EnrolledStudent[]> {
    const records = await this.prisma.enrollment.findMany({
      where: { courseId },
      include: {
        student: {
          select: { id: true, fullName: true, email: true },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });

    return records.map((record) => ({
      enrollmentId: record.id,
      studentId: record.student.id,
      fullName: record.student.fullName,
      email: record.student.email,
      enrolledAt: record.enrolledAt,
    }));
  }

  async enroll(courseId: number, studentId: number): Promise<Enrollment> {
    const record = await this.prisma.enrollment.create({
      data: { courseId, studentId },
    });
    return new Enrollment({
      id: record.id,
      courseId: record.courseId,
      studentId: record.studentId,
      enrolledAt: record.enrolledAt,
    });
  }

  async unenroll(courseId: number, studentId: number): Promise<void> {
    await this.prisma.enrollment.delete({
      where: { courseId_studentId: { courseId, studentId } },
    });
  }
}
