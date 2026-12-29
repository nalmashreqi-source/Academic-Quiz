import { Inject, Injectable } from '@nestjs/common';
import type { AssignedStudentGroup } from '../../domain/entities/enrollment.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../../domain/interfaces/course.repository.js';
import {
  ENROLLMENT_REPOSITORY,
  type EnrollmentRepository,
} from '../../domain/interfaces/enrollment.repository.js';
import {
  GROUP_REPOSITORY,
  type GroupRepository,
} from '../../domain/interfaces/group.repository.js';

export interface AssignStudentGroupCommand {
  courseId: number;
  studentId: number;
  groupId: number | null;
  actorId: number;
  actorRole: UserRole;
}

@Injectable()
export class AssignStudentGroupUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
    @Inject(GROUP_REPOSITORY) private readonly groups: GroupRepository,
    @Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository,
  ) {}

  async execute(command: AssignStudentGroupCommand): Promise<AssignedStudentGroup> {
    const course = await this.courses.findById(command.courseId);
    if (!course) {
      throw new NotFoundDomainException('Course not found');
    }

    if (command.actorRole !== UserRole.ADMIN && !course.isOwnedBy(command.actorId)) {
      throw new ForbiddenDomainException('You do not have permission to assign groups here');
    }

    const enrollment = await this.enrollments.findByCourseAndStudent(course.id, command.studentId);
    if (!enrollment) {
      throw new NotFoundDomainException('Student is not enrolled in this course');
    }

    let groupName: string | null = null;
    if (command.groupId !== null) {
      const group = await this.groups.findById(command.groupId);
      if (!group) {
        throw new NotFoundDomainException('Group not found');
      }
      if (!group.belongsToCourse(course.id)) {
        throw new BadRequestDomainException('Group does not belong to this course');
      }
      groupName = group.name;
    }

    const updated = await this.enrollments.assignGroup(
      course.id,
      command.studentId,
      command.groupId,
    );

    return {
      enrollmentId: updated.id,
      courseId: updated.courseId,
      studentId: updated.studentId,
      groupId: updated.groupId,
      groupName,
      enrolledAt: updated.enrolledAt,
    };
  }
}
