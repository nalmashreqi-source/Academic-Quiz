import { Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import type {
  WorkspaceCourseSummary,
  WorkspaceOverviewMetrics,
} from '../../domain/entities/workspace.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import type {
  WorkspaceDataSnapshot,
  WorkspaceQueryRepository,
} from '../../domain/interfaces/workspace.repository.js';
import { ExamStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PrismaWorkspaceQueryRepository implements WorkspaceQueryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOverviewForUser(userId: number, role: UserRole): Promise<WorkspaceDataSnapshot> {
    const courseWhere =
      role === UserRole.ADMIN
        ? {}
        : role === UserRole.INSTRUCTOR
          ? { instructorId: userId }
          : { enrollments: { some: { studentId: userId } } };

    const courseRecords = await this.prisma.course.findMany({
      where: courseWhere,
      orderBy: { updatedAt: 'desc' },
      include: {
        instructor: {
          select: { id: true, fullName: true },
        },
        _count: {
          select: {
            enrollments: true,
            groups: true,
            questions: true,
            exams: true,
          },
        },
        exams: {
          select: { status: true },
        },
      },
    });

    const courses: WorkspaceCourseSummary[] = courseRecords.map((course) => ({
      id: course.id,
      code: course.code,
      title: course.title,
      description: course.description,
      instructorId: course.instructorId,
      instructorName: course.instructor.fullName,
      studentsCount: course._count.enrollments,
      groupsCount: course._count.groups,
      questionsCount: course._count.questions,
      examsCount: course._count.exams,
      publishedExamsCount: course.exams.filter((exam) => exam.status === ExamStatus.PUBLISHED).length,
      createdAt: course.createdAt,
      updatedAt: course.updatedAt,
    }));

    const courseIds = courseRecords.map((course) => course.id);

    const [uniqueStudentRows, attemptsCount] =
      courseIds.length === 0
        ? [[], 0]
        : await Promise.all([
            this.prisma.enrollment.findMany({
              where: {
                courseId: { in: courseIds },
                ...(role === UserRole.STUDENT ? { studentId: userId } : {}),
              },
              distinct: ['studentId'],
              select: { studentId: true },
            }),
            this.prisma.attempt.count({
              where: {
                exam: { courseId: { in: courseIds } },
                ...(role === UserRole.STUDENT ? { studentId: userId } : {}),
              },
            }),
          ]);

    const publishedExamsCount = courses.reduce((sum, course) => sum + course.publishedExamsCount, 0);
    const draftExamsCount = courseRecords.reduce(
      (sum, course) => sum + course.exams.filter((exam) => exam.status === ExamStatus.DRAFT).length,
      0,
    );
    const closedExamsCount = courseRecords.reduce(
      (sum, course) => sum + course.exams.filter((exam) => exam.status === ExamStatus.CLOSED).length,
      0,
    );

    const metrics: WorkspaceOverviewMetrics = {
      coursesCount: courses.length,
      groupsCount: courses.reduce((sum, course) => sum + course.groupsCount, 0),
      enrollmentsCount: courses.reduce((sum, course) => sum + course.studentsCount, 0),
      uniqueStudentsCount: uniqueStudentRows.length,
      questionsCount: courses.reduce((sum, course) => sum + course.questionsCount, 0),
      examsCount: courses.reduce((sum, course) => sum + course.examsCount, 0),
      publishedExamsCount,
      draftExamsCount,
      closedExamsCount,
      attemptsCount,
    };

    let recentUsers: PublicUser[] = [];

    if (role === UserRole.ADMIN) {
      const [
        totalUsersCount,
        activeUsersCount,
        adminsCount,
        instructorsCount,
        studentsCount,
        latestUserRecords,
      ] = await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { isActive: true } }),
        this.prisma.user.count({ where: { role: UserRole.ADMIN } }),
        this.prisma.user.count({ where: { role: UserRole.INSTRUCTOR } }),
        this.prisma.user.count({ where: { role: UserRole.STUDENT } }),
        this.prisma.user.findMany({
          orderBy: { createdAt: 'desc' },
          take: 6,
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
      ]);

      metrics.totalUsersCount = totalUsersCount;
      metrics.activeUsersCount = activeUsersCount;
      metrics.inactiveUsersCount = totalUsersCount - activeUsersCount;
      metrics.adminsCount = adminsCount;
      metrics.instructorsCount = instructorsCount;
      metrics.studentsCount = studentsCount;

      recentUsers = latestUserRecords.map((record) => ({
        id: record.id,
        email: record.email,
        fullName: record.fullName,
        role: record.role as UserRole,
        isActive: record.isActive,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      }));
    }

    return { metrics, courses, recentUsers };
  }
}
