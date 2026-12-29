import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class JoinExamDto {
  @ApiPropertyOptional({ example: 'CS301-MID', maxLength: 16 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(16)
  code?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  examId?: number;
}

export class SaveAnswerDto {
  @ApiProperty({ example: 101 })
  @IsInt()
  @Min(1)
  questionId!: number;

  @ApiProperty({ example: 1001 })
  @IsInt()
  @Min(1)
  choiceId!: number;
}
