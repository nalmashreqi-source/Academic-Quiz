import { Injectable } from '@nestjs/common';
import { Group, type GroupSummary } from '../../domain/entities/group.entity.js';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type {
  CreateGroupInput,
  GroupDependenciesCount,
  GroupRepository,
  UpdateGroupInput,
} from '../../domain/interfaces/group.repository.js';
import type { Group as PrismaGroup } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import { isPrismaErrorCode } from './prisma-error.helper.js';

@Injectable()
export class PrismaGroupRepository implements GroupRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Group | null> {
    const record = await this.prisma.group.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByCourseAndId(courseId: number, groupId: number): Promise<Group | null> {
    const record = await this.prisma.group.findUnique({
      where: { id_courseId: { id: groupId, courseId } },
    });
    return record ? this.toDomain(record) : null;
  }

  async findByCourseAndName(courseId: number, name: string): Promise<Group | null> {
    const record = await this.prisma.group.findFirst({
      where: {
        courseId,
        name: { equals: name, mode: 'insensitive' },
      },
    });
    return record ? this.toDomain(record) : null;
  }

  async listByCourse(courseId: number): Promise<GroupSummary[]> {
    const records = await this.prisma.group.findMany({
      where: { courseId },
      include: {
        _count: {
          select: {
            enrollments: true,
            exams: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return records.map((record) => ({
      id: record.id,
      courseId: record.courseId,
      name: record.name,
      description: record.description,
      studentsCount: record._count.enrollments,
      examsCount: record._count.exams,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }));
  }

  async countDependencies(courseId: number, groupId: number): Promise<GroupDependenciesCount> {
    const record = await this.prisma.group.findUnique({
      where: { id_courseId: { id: groupId, courseId } },
      select: {
        _count: {
          select: {
            enrollments: true,
            exams: true,
          },
        },
      },
    });

    if (!record) {
      throw new NotFoundDomainException('Group not found in this course');
    }

    return {
      studentsCount: record._count.enrollments,
      examsCount: record._count.exams,
    };
  }

  async create(data: CreateGroupInput): Promise<Group> {
    try {
      const record = await this.prisma.group.create({
        data: {
          courseId: data.courseId,
          name: data.name,
          description: data.description,
        },
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictDomainException(`Group "${data.name}" already exists in this course`);
      }
      throw error;
    }
  }

  async update(courseId: number, groupId: number, data: UpdateGroupInput): Promise<Group> {
    try {
      const record = await this.prisma.group.update({
        where: { id_courseId: { id: groupId, courseId } },
        data,
      });
      return this.toDomain(record);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        const message = data.name
          ? `Group "${data.name}" already exists in this course`
          : 'Group name already exists in this course';
        throw new ConflictDomainException(message);
      }
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Group not found in this course');
      }
      throw error;
    }
  }

  async delete(courseId: number, groupId: number): Promise<void> {
    try {
      await this.prisma.group.delete({
        where: { id_courseId: { id: groupId, courseId } },
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2003')) {
        throw new ConflictDomainException(
          'Cannot delete group while students or exams are linked to it',
        );
      }
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundDomainException('Group not found in this course');
      }
      throw error;
    }
  }

  private toDomain(record: PrismaGroup): Group {
    return new Group({
      id: record.id,
      courseId: record.courseId,
      name: record.name,
      description: record.description,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
