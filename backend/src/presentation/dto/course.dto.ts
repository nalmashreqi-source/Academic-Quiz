import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCourseDto {
  @ApiProperty({ example: 'CS301', maxLength: 32 })
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  code!: string;

  @ApiProperty({ example: 'Software Engineering II', maxLength: 160 })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @ApiPropertyOptional({ example: 'Covers Clean Architecture, testing, and team projects.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class UpdateCourseDto {
  @ApiPropertyOptional({ example: 'CS302', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  code?: string;

  @ApiPropertyOptional({ example: 'Software Engineering II (Updated)', maxLength: 160 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({ example: 'Updated course description.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class EnrollStudentDto {
  @ApiProperty({ example: 'student@university.edu' })
  @IsEmail()
  @MaxLength(320)
  email!: string;
}
