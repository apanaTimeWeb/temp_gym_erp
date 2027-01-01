// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/profile/password matching frontend UpdateSuperadminPasswordPayload (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> SuperadminAccountSecurityUpdatePasswordDto -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { IsString, MaxLength, MinLength } from 'class-validator';

import {
  SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH,
  SUPERADMIN_SECURITY_PASSWORD_MIN_LENGTH,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-constants/superadmin-account-security.constants';

/** Password change DTO. Passwords are NEVER trimmed so exact whitespace stays preserved. */
export class SuperadminAccountSecurityUpdatePasswordDto {
  @ApiProperty({
    description: 'Current account password for re-authentication',
    minLength: 1,
    maxLength: SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH)
  currentPassword!: string;

  @ApiProperty({
    description: 'New account password (8-128 chars)',
    minLength: SUPERADMIN_SECURITY_PASSWORD_MIN_LENGTH,
    maxLength: SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH,
  })
  @IsString()
  @MinLength(SUPERADMIN_SECURITY_PASSWORD_MIN_LENGTH)
  @MaxLength(SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH)
  newPassword!: string;
}
