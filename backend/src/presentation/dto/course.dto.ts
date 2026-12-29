import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateCourseDto {
  @ApiProperty({ example: 'CS301', maxLength: 32 })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  code!: string;

  @ApiProperty({ example: 'Software Engineering II', maxLength: 160 })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'Covers Clean Architecture, testing, and team projects.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

export class UpdateCourseDto {
  @ApiPropertyOptional({ example: 'CS302', maxLength: 32 })
  // Reject explicit null while allowing the field to be omitted.
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  code?: string;

  @ApiPropertyOptional({ example: 'Software Engineering II (Updated)', maxLength: 160 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'Updated course description.',
  })
  // Allow explicit null so clients can clear an existing description.
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

export class EnrollStudentDto {
  @ApiProperty({ example: 'student@university.edu' })
  @IsEmail()
  @MaxLength(320)
  email!: string;
}
