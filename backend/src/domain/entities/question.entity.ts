export interface QuestionChoiceProps {
  id?: number;
  text: string;
  isCorrect: boolean;
  position: number;
}

export interface QuestionProps {
  id: number;
  courseId: number;
  createdById: number;
  text: string;
  points: number;
  choices: QuestionChoiceProps[];
  createdAt: Date;
  updatedAt: Date;
}

export interface QuestionSummary extends Omit<QuestionProps, 'choices'> {
  choicesCount: number;
}

export class Question {
  readonly id: number;
  readonly courseId: number;
  readonly createdById: number;
  readonly text: string;
  readonly points: number;
  readonly choices: QuestionChoiceProps[];
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: QuestionProps) {
    this.id = props.id;
    this.courseId = props.courseId;
    this.createdById = props.createdById;
    this.text = props.text;
    this.points = props.points;
    this.choices = props.choices;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
