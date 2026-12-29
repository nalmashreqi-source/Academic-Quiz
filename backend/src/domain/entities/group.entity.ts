export interface GroupProps {
  id: number;
  courseId: number;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Group {
  readonly id: number;
  readonly courseId: number;
  readonly name: string;
  readonly description: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: GroupProps) {
    this.id = props.id;
    this.courseId = props.courseId;
    this.name = props.name;
    this.description = props.description;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  belongsToCourse(courseId: number): boolean {
    return this.courseId === courseId;
  }
}

export interface GroupSummary {
  id: number;
  courseId: number;
  name: string;
  description: string | null;
  studentsCount: number;
  examsCount: number;
  createdAt: Date;
  updatedAt: Date;
}
