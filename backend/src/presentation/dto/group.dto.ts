import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsString, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateGroupDto {
  @ApiProperty({ example: 'Group A', maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'Morning lab section.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

export class UpdateGroupDto {
  @ApiPropertyOptional({ example: 'Group A - Morning', maxLength: 120 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'Updated section notes.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

export class AssignStudentGroupDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 1,
    description: 'Target group ID within the same course, or null to unassign the student.',
  })
  // Allow explicit null to clear assignment while rejecting undefined, <= 0, or non-integers.
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  groupId!: number | null;
}
