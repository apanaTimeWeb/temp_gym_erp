// RESPONSIBILITY: Validates PATCH /api/v1/superadmin/profile/2fa matching frontend Toggle2FAPayload (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> SuperadminAccountSecurityToggleTwoFactorDto -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { IsBoolean, IsString, MaxLength, MinLength } from 'class-validator';

import { SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-constants/superadmin-account-security.constants';

/** Two-factor toggle DTO. Password is NEVER trimmed so exact whitespace stays preserved. */
export class SuperadminAccountSecurityToggleTwoFactorDto {
  @ApiProperty({ description: 'Desired 2FA status (true to enable, false to disable)' })
  @IsBoolean()
  enabled!: boolean;

  @ApiProperty({
    description: 'Current account password confirming the security change',
    minLength: 1,
    maxLength: SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH)
  password!: string;
}
