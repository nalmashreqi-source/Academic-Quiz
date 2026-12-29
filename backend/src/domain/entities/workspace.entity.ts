import type { PublicUser } from './user.entity.js';
import type { UserRole } from '../enums/user-role.enum.js';

export interface WorkspaceCourseSummary {
  id: number;
  code: string;
  title: string;
  description: string | null;
  instructorId: number;
  instructorName: string;
  studentsCount: number;
  groupsCount: number;
  questionsCount: number;
  examsCount: number;
  publishedExamsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkspaceCourseReadiness extends WorkspaceCourseSummary {
  hasStudents: boolean;
  hasGroups: boolean;
  hasQuestions: boolean;
  hasPublishedExam: boolean;
  readinessPercent: number;
}

export interface WorkspaceOverviewMetrics {
  coursesCount: number;
  groupsCount: number;
  enrollmentsCount: number;
  uniqueStudentsCount: number;
  questionsCount: number;
  examsCount: number;
  publishedExamsCount: number;
  draftExamsCount: number;
  closedExamsCount: number;
  attemptsCount: number;
  // Populated for ADMIN only
  totalUsersCount?: number;
  activeUsersCount?: number;
  inactiveUsersCount?: number;
  adminsCount?: number;
  instructorsCount?: number;
  studentsCount?: number;
}

export interface WorkspaceOverview {
  owner: PublicUser;
  scope: UserRole;
  metrics: WorkspaceOverviewMetrics;
  courses: WorkspaceCourseSummary[];
  recentUsers: PublicUser[];
}

export interface InstructorWorkspace {
  owner: PublicUser;
  metrics: WorkspaceOverviewMetrics;
  courses: WorkspaceCourseReadiness[];
  readinessSummary: {
    totalCourses: number;
    coursesWithStudents: number;
    coursesWithGroups: number;
    coursesWithQuestions: number;
    coursesWithPublishedExams: number;
  };
}
