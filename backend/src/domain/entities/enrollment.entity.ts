export interface EnrollmentProps {
  id: number;
  courseId: number;
  studentId: number;
  groupId?: number | null;
  enrolledAt: Date;
}

export class Enrollment {
  readonly id: number;
  readonly courseId: number;
  readonly studentId: number;
  readonly groupId: number | null;
  readonly enrolledAt: Date;

  constructor(props: EnrollmentProps) {
    this.id = props.id;
    this.courseId = props.courseId;
    this.studentId = props.studentId;
    this.groupId = props.groupId ?? null;
    this.enrolledAt = props.enrolledAt;
  }
}

export interface EnrolledStudent {
  enrollmentId: number;
  studentId: number;
  fullName: string;
  email: string;
  groupId: number | null;
  groupName: string | null;
  enrolledAt: Date;
}

export interface AssignedStudentGroup {
  enrollmentId: number;
  courseId: number;
  studentId: number;
  groupId: number | null;
  groupName: string | null;
  enrolledAt: Date;
}
