export interface EnrollmentProps {
  id: number;
  courseId: number;
  studentId: number;
  enrolledAt: Date;
}

export class Enrollment {
  readonly id: number;
  readonly courseId: number;
  readonly studentId: number;
  readonly enrolledAt: Date;

  constructor(props: EnrollmentProps) {
    this.id = props.id;
    this.courseId = props.courseId;
    this.studentId = props.studentId;
    this.enrolledAt = props.enrolledAt;
  }
}

export interface EnrolledStudent {
  enrollmentId: number;
  studentId: number;
  fullName: string;
  email: string;
  enrolledAt: Date;
}
