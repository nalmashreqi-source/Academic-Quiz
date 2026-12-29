export interface ResultProps {
  id: number;
  attemptId: number;
  score: number;
  maxScore: number;
  isPublished: boolean;
  publishedAt: Date | null;
  createdAt: Date;
}

export class Result {
  readonly id: number;
  readonly attemptId: number;
  readonly score: number;
  readonly maxScore: number;
  readonly isPublished: boolean;
  readonly publishedAt: Date | null;
  readonly createdAt: Date;

  constructor(props: ResultProps) {
    this.id = props.id;
    this.attemptId = props.attemptId;
    this.score = props.score;
    this.maxScore = props.maxScore;
    this.isPublished = props.isPublished;
    this.publishedAt = props.publishedAt;
    this.createdAt = props.createdAt;
  }
}

export interface StudentQuestionBreakdown {
  questionId: number;
  position: number;
  text: string;
  points: number;
  selectedChoiceId: number | null;
  selectedChoiceText: string | null;
  correctChoiceId: number | null;
  correctChoiceText: string | null;
  isCorrect: boolean;
  earnedPoints: number;
}

export interface StudentResultView {
  attemptId: number;
  examId: number;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  studentId: number;
  attemptStatus: string;
  submittedAt: Date | null;
  isPublished: boolean;
  publishedAt: Date | null;
  score: number | null;
  maxScore: number | null;
  percentage: number | null;
  breakdown: StudentQuestionBreakdown[];
}

export interface StudentAttemptHistoryItem {
  attemptId: number;
  examId: number;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  status: string;
  startedAt: Date;
  submittedAt: Date | null;
  isPublished: boolean;
  score: number | null;
  maxScore: number | null;
}

export interface ExamResultRow {
  attemptId: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  attemptStatus: string;
  submittedAt: Date | null;
  score: number;
  maxScore: number;
  percentage: number;
  isPublished: boolean;
  publishedAt: Date | null;
}

export interface ExamResultsOverview {
  examId: number;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  instructorId: number;
  totalPoints: number;
  showResultsImmediately: boolean;
  results: ExamResultRow[];
}
