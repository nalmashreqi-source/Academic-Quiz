import { Type, Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsInt, IsString, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class ExamDraftDto {
  @ApiProperty({ maxLength: 160 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(160)
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trim) @IsString() @MaxLength(2000)
  description?: string | null;

  @ApiProperty({ minimum: 1, maximum: 1440 })
  @IsInt() @Min(1) @Max(1440)
  durationMinutes!: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsInt() @Min(1) @Max(2147483647)
  groupId?: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsDateString({ strict: true })
  startsAt?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsDateString({ strict: true })
  endsAt?: string | null;

  @ApiPropertyOptional({ minimum: 1, maximum: 100 })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt() @Min(1) @Max(100)
  maxAttempts?: number;

  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  showResultsImmediately?: boolean;
}
export class CreateExamDto extends ExamDraftDto {
  @ApiProperty()
  @IsInt() @Min(1) @Max(2147483647)
  courseId!: number;
}
export class UpdateExamDto extends PartialType(ExamDraftDto, { skipNullProperties: false }) {}
export class ExamQuestionDto {
  @ApiProperty()
  @IsInt() @Min(1) @Max(2147483647)
  questionId!: number;
  @ApiProperty()
  @IsInt() @Min(1) @Max(10000)
  points!: number;
}
export class ReplaceExamQuestionsDto {
  @ApiProperty({ type: [ExamQuestionDto] })
  @IsArray() @ArrayMaxSize(200)
  @ValidateNested({ each: true }) @Type(() => ExamQuestionDto)
  questions!: ExamQuestionDto[];
}
