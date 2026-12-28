export interface CourseProps {
  id: number;
  code: string;
  title: string;
  description: string | null;
  instructorId: number;
  createdAt: Date;
  updatedAt: Date;
}

export class Course {
  readonly id: number;
  readonly code: string;
  readonly title: string;
  readonly description: string | null;
  readonly instructorId: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: CourseProps) {
    this.id = props.id;
    this.code = props.code;
    this.title = props.title;
    this.description = props.description;
    this.instructorId = props.instructorId;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  isOwnedBy(userId: number): boolean {
    return this.instructorId === userId;
  }
}
