// RESPONSIBILITY: Validated DTOs for profile-overview query, updateProfile, and updatePassword routes (Rules 12, 82A).
// FLOW: HTTP -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> Controllers.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { ADMIN_PROFILE_PHONE_PATTERN } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-constants/admin-profile-overview.constants';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function sanitizeName({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? sanitizePlainText(value) : value;
}

export class AdminProfileQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class UpdateAdminProfileDto {
  @ApiProperty({ minLength: 2, maxLength: 100, example: 'Aarav Mehta' })
  @Transform(sanitizeName)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ minLength: 7, maxLength: 20, example: '+91 9876543210' })
  @Transform(trimStr)
  @IsString()
  @MinLength(7)
  @MaxLength(20)
  @Matches(ADMIN_PROFILE_PHONE_PATTERN)
  phone!: string;
}

export class UpdateAdminPasswordDto {
  @ApiProperty({ minLength: 1, maxLength: 128 })
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  confirmPassword!: string;
}
