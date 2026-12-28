// RESPONSIBILITY: Validates PATCH /api/v1/manager/profile and PATCH /api/v1/manager/profile/password payloads (Rules 37, 46, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> CommandController -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { MANAGER_PROFILE_BOUNDS } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-constants/manager-profile-and-security.constants';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Request DTO for PATCH /api/v1/manager/profile (strictly name + phone; prevents mass assignment). */
export class UpdateManagerProfileDto {
  @ApiProperty({
    description: 'Sanitized display name (2-120 chars)',
    minLength: MANAGER_PROFILE_BOUNDS.NAME_MIN,
    maxLength: MANAGER_PROFILE_BOUNDS.NAME_MAX,
  })
  @Transform(trimString)
  @IsString()
  @MinLength(MANAGER_PROFILE_BOUNDS.NAME_MIN)
  @MaxLength(MANAGER_PROFILE_BOUNDS.NAME_MAX)
  name!: string;

  @ApiProperty({
    description: 'Contact phone number (raw 7-32 chars; normalized value must fit 7-20 chars)',
    minLength: MANAGER_PROFILE_BOUNDS.PHONE_INPUT_MIN,
    maxLength: MANAGER_PROFILE_BOUNDS.PHONE_INPUT_MAX,
  })
  @Transform(trimString)
  @IsString()
  @MinLength(MANAGER_PROFILE_BOUNDS.PHONE_INPUT_MIN)
  @MaxLength(MANAGER_PROFILE_BOUNDS.PHONE_INPUT_MAX)
  phone!: string;
}

/** Request DTO for PATCH /api/v1/manager/profile/password. Passwords are NEVER trimmed. */
export class UpdateManagerPasswordDto {
  @ApiProperty({
    description: 'Current account password for re-authentication',
    minLength: MANAGER_PROFILE_BOUNDS.PASSWORD_CURRENT_MIN,
    maxLength: MANAGER_PROFILE_BOUNDS.PASSWORD_MAX,
  })
  @IsString()
  @MinLength(MANAGER_PROFILE_BOUNDS.PASSWORD_CURRENT_MIN)
  @MaxLength(MANAGER_PROFILE_BOUNDS.PASSWORD_MAX)
  currentPassword!: string;

  @ApiProperty({
    description: 'New account password (8-128 chars)',
    minLength: MANAGER_PROFILE_BOUNDS.PASSWORD_MIN,
    maxLength: MANAGER_PROFILE_BOUNDS.PASSWORD_MAX,
  })
  @IsString()
  @MinLength(MANAGER_PROFILE_BOUNDS.PASSWORD_MIN)
  @MaxLength(MANAGER_PROFILE_BOUNDS.PASSWORD_MAX)
  newPassword!: string;

  @ApiProperty({
    description: 'Must match newPassword verbatim',
    minLength: MANAGER_PROFILE_BOUNDS.PASSWORD_CURRENT_MIN,
    maxLength: MANAGER_PROFILE_BOUNDS.PASSWORD_MAX,
  })
  @IsString()
  @MinLength(MANAGER_PROFILE_BOUNDS.PASSWORD_CURRENT_MIN)
  @MaxLength(MANAGER_PROFILE_BOUNDS.PASSWORD_MAX)
  confirmPassword!: string;
}
