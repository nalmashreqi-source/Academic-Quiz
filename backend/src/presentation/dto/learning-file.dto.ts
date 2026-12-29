import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class LearningFilesQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  courseId!: number;
}

export class UploadLearningFileDto extends LearningFilesQueryDto {}
