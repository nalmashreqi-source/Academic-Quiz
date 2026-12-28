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
  description?: string;
}

export interface UpdateCoursePayload {
  code?: string;
  title?: string;
  description?: string;
}

export interface EnrolledStudent {
  enrollmentId: number;
  studentId: number;
  fullName: string;
  email: string;
  enrolledAt: string;
}
