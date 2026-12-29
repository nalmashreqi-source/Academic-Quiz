import { Inject, Injectable } from '@nestjs/common';
import type { Group } from '../../domain/entities/group.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../../domain/interfaces/course.repository.js';
import {
  GROUP_REPOSITORY,
  type GroupRepository,
} from '../../domain/interfaces/group.repository.js';

export interface UpdateGroupCommand {
  courseId: number;
  groupId: number;
  name?: string;
  description?: string | null;
  actorId: number;
  actorRole: UserRole;
}

@Injectable()
export class UpdateGroupUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(GROUP_REPOSITORY) private readonly groups: GroupRepository,
  ) {}

  async execute(command: UpdateGroupCommand): Promise<Group> {
    const course = await this.courses.findById(command.courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (command.actorRole !== UserRole.ADMIN && !course.isOwnedBy(command.actorId)) {
      throw new ForbiddenDomainException('You do not have permission to update groups here');
    }

    const group = await this.groups.findByCourseAndId(course.id, command.groupId);
    if (!group) {
      throw new NotFoundDomainException('Group not found in this course');
    }

    let nextName: string | undefined;
    if (command.name !== undefined) {
      if (typeof command.name !== 'string' || !command.name.trim()) {
        throw new BadRequestDomainException('Group name cannot be empty');
      }
      nextName = command.name.trim();
      if (nextName.toLowerCase() !== group.name.toLowerCase()) {
        const existing = await this.groups.findByCourseAndName(course.id, nextName);
        if (existing && existing.id !== group.id) {
          throw new ConflictDomainException(`Group "${nextName}" already exists in this course`);
        }
      }
    }

    return this.groups.update(course.id, group.id, {
      ...(nextName !== undefined ? { name: nextName } : {}),
      ...(command.description !== undefined
        ? { description: command.description?.trim() || null }
        : {}),
    });
  }
}
