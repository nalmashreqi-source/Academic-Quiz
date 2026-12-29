export type UserRole = 'ADMIN' | 'INSTRUCTOR' | 'STUDENT';

export interface PublicUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: PublicUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  fullName: string;
  password: string;
  role: 'STUDENT' | 'INSTRUCTOR';
}

export interface UpdateProfilePayload {
  fullName?: string;
  email?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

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
  createdAt: string;
  updatedAt: string;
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
