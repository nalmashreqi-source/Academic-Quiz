import { Inject, Injectable } from '@nestjs/common';
import type { GroupSummary } from '../../domain/entities/group.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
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

@Injectable()
export class ListCourseGroupsUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(GROUP_REPOSITORY) private readonly groups: GroupRepository,
  ) {}

  async execute(courseId: number, actorId: number, actorRole: UserRole): Promise<GroupSummary[]> {
    const course = await this.courses.findById(courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (actorRole !== UserRole.ADMIN && !course.isOwnedBy(actorId)) {
      throw new ForbiddenDomainException('You do not have permission to view groups here');
    }

    return this.groups.listByCourse(course.id);
  }
}
