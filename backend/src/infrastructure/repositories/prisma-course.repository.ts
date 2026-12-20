import { Injectable } from '@nestjs/common';
import { Course } from '../../domain/entities/course.entity.js';
import type {
  CourseRepository,
  CreateCourseInput,
  UpdateCourseInput,
} from '../../domain/interfaces/course.repository.js';
import type { Course as PrismaCourse } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';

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
    const records = await this.prisma.course.findMany({ orderBy: { createdAt: 'desc' } });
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

  async create(data: CreateCourseInput): Promise<Course> {
    const record = await this.prisma.course.create({
      data: {
        code: data.code,
        title: data.title,
        description: data.description,
        instructorId: data.instructorId,
      },
    });
    return this.toDomain(record);
  }

  async update(id: number, data: UpdateCourseInput): Promise<Course> {
    const record = await this.prisma.course.update({
      where: { id },
      data,
    });
    return this.toDomain(record);
  }

  async delete(id: number): Promise<void> {
    await this.prisma.course.delete({ where: { id } });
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
