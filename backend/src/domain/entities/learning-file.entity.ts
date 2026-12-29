export interface LearningFileProps {
  id: number;
  courseId: number;
  uploadedById: number;
  displayName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

export class LearningFile {
  readonly id: number;
  readonly courseId: number;
  readonly uploadedById: number;
  readonly displayName: string;
  readonly storageKey: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly createdAt: Date;

  constructor(props: LearningFileProps) {
    this.id = props.id;
    this.courseId = props.courseId;
    this.uploadedById = props.uploadedById;
    this.displayName = props.displayName;
    this.storageKey = props.storageKey;
    this.mimeType = props.mimeType;
    this.sizeBytes = props.sizeBytes;
    this.createdAt = props.createdAt;
  }
}
