export interface Course {
  id: number;
  code: string;
  title: string;
  description: string | null;
  instructorId: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCoursePayload {
  code: string;
  title: string;
  description?: string | null;
}

export interface UpdateCoursePayload {
  code?: string;
  title?: string;
  description?: string | null;
}

export interface EnrolledStudent {
  enrollmentId: number;
  studentId: number;
  fullName: string;
  email: string;
  groupId: number | null;
  groupName: string | null;
  enrolledAt: string;
}

export interface Group {
  id: number;
  courseId: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GroupSummary extends Group {
  studentsCount: number;
  examsCount: number;
}

export interface CreateGroupPayload {
  name: string;
  description?: string | null;
}

export interface UpdateGroupPayload {
  name?: string;
  description?: string | null;
}

export interface AssignedStudentGroup {
  enrollmentId: number;
  courseId: number;
  studentId: number;
  groupId: number | null;
  groupName: string | null;
  enrolledAt: string;
}
