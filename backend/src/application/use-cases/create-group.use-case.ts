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

export interface CreateGroupCommand {
  courseId: number;
  name: string;
  description?: string | null;
  actorId: number;
  actorRole: UserRole;
}

@Injectable()
export class CreateGroupUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(GROUP_REPOSITORY) private readonly groups: GroupRepository,
  ) {}

  async execute(command: CreateGroupCommand): Promise<Group> {
    if (typeof command.name !== 'string' || !command.name.trim()) {
      throw new BadRequestDomainException('Group name cannot be empty');
    }

    const course = await this.courses.findById(command.courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (command.actorRole !== UserRole.ADMIN && !course.isOwnedBy(command.actorId)) {
      throw new ForbiddenDomainException('You do not have permission to manage groups here');
    }

    const name = command.name.trim();
    const existing = await this.groups.findByCourseAndName(course.id, name);
    if (existing) {
      throw new ConflictDomainException(`Group "${name}" already exists in this course`);
    }

    return this.groups.create({
      courseId: course.id,
      name,
      description: command.description?.trim() || null,
    });
  }
}
