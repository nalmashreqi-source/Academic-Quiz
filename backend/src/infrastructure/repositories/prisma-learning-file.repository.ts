import { Injectable } from '@nestjs/common';
import { LearningFile } from '../../domain/entities/learning-file.entity.js';
import type {
  CreateLearningFileInput,
  LearningFileRepository,
} from '../../domain/interfaces/learning-file.repository.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaLearningFileRepository implements LearningFileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<LearningFile | null> {
    const record = await this.prisma.learningFile.findUnique({ where: { id } });
    return record ? new LearningFile(record) : null;
  }

  async listByCourse(courseId: number): Promise<LearningFile[]> {
    const records = await this.prisma.learningFile.findMany({
      where: { courseId },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => new LearningFile(record));
  }

  async create(data: CreateLearningFileInput): Promise<LearningFile> {
    const record = await this.prisma.learningFile.create({ data });
    return new LearningFile(record);
  }

  async delete(id: number): Promise<void> {
    await this.prisma.learningFile.delete({ where: { id } });
  }
}
