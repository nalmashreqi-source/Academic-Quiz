import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsString, MaxLength, ValidateIf } from 'class-validator';
import { UserRole } from '../../domain/enums/user-role.enum.js';

export class ListUsersQueryDto {
  @ApiPropertyOptional({ enum: UserRole })
  @ValidateIf((_, value) => value !== undefined && value !== '')
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional({ example: 'ahmad' })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ example: true })
  @ValidateIf((_, value) => value !== undefined && value !== '')
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateUserRoleDto {
  @ApiProperty({ enum: UserRole })
  @IsEnum(UserRole)
  role!: UserRole;
}

export class UpdateUserStatusDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isActive!: boolean;
}
