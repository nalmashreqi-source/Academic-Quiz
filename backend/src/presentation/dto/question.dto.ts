import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class QuestionChoiceDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  text!: string;

  @IsBoolean()
  isCorrect!: boolean;

  @IsInt()
  @Min(1)
  position!: number;
}

export class CreateQuestionDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  courseId!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  text!: string;

  @IsInt()
  @Min(1)
  @Max(1000000)
  points!: number;

  @ValidateNested({ each: true })
  @Type(() => QuestionChoiceDto)
  choices!: QuestionChoiceDto[];
}

export class UpdateQuestionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  text?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000000)
  points?: number;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => QuestionChoiceDto)
  choices?: QuestionChoiceDto[];
}

export class ListQuestionsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  courseId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
