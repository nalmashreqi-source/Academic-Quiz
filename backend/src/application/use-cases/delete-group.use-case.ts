import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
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

@Injectable()
export class DeleteGroupUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(GROUP_REPOSITORY) private readonly groups: GroupRepository,
  ) {}

  async execute(
    courseId: number,
    groupId: number,
    actorId: number,
    actorRole: UserRole,
  ): Promise<void> {
    const course = await this.courses.findById(courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (actorRole !== UserRole.ADMIN && !course.isOwnedBy(actorId)) {
      throw new ForbiddenDomainException('You do not have permission to delete groups here');
    }

    const group = await this.groups.findByCourseAndId(course.id, groupId);
    if (!group) {
      throw new NotFoundDomainException('Group not found in this course');
    }

    const { studentsCount, examsCount } = await this.groups.countDependencies(course.id, group.id);
    if (studentsCount > 0 || examsCount > 0) {
      throw new ConflictDomainException(
        `Cannot delete group while it has ${studentsCount} enrolled student(s) and ${examsCount} linked exam(s)`,
      );
    }

    await this.groups.delete(course.id, group.id);
  }
}
