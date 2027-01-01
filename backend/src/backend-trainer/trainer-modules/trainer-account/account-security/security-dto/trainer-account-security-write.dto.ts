// RESPONSIBILITY: Validates PATCH /api/v1/trainer/trainer_profile/password request payload 1:1 with FE contract (Rules 3, 12, 37).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import { TRAINER_SECURITY_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-constants/trainer-account-security.constants';

/**
 * Request DTO matching FE TrainerAccountSecurityUpdatePasswordPayload ({ currentPassword, newPassword }).
 * Optional confirmPassword is accepted and verified server-side when supplied by alternate clients.
 */
export class UpdateTrainerAccountSecurityPasswordDto {
  @ApiProperty({
    minLength: TRAINER_SECURITY_BOUNDS.CURRENT_PASSWORD_MIN,
    maxLength: TRAINER_SECURITY_BOUNDS.PASSWORD_MAX,
    description: 'Current account password for constant-time verification.',
  })
  @IsString()
  @MinLength(TRAINER_SECURITY_BOUNDS.CURRENT_PASSWORD_MIN)
  @MaxLength(TRAINER_SECURITY_BOUNDS.PASSWORD_MAX)
  currentPassword!: string;

  @ApiProperty({
    minLength: TRAINER_SECURITY_BOUNDS.NEW_PASSWORD_MIN,
    maxLength: TRAINER_SECURITY_BOUNDS.PASSWORD_MAX,
    description: 'New password (8-128 chars; matched 1:1 to FE Zod schema and maxLength={128}).',
  })
  @IsString()
  @MinLength(TRAINER_SECURITY_BOUNDS.NEW_PASSWORD_MIN)
  @MaxLength(TRAINER_SECURITY_BOUNDS.PASSWORD_MAX)
  newPassword!: string;

  @ApiPropertyOptional({
    minLength: TRAINER_SECURITY_BOUNDS.NEW_PASSWORD_MIN,
    maxLength: TRAINER_SECURITY_BOUNDS.PASSWORD_MAX,
    description: 'Optional confirmation password; validated for exact equality when supplied.',
  })
  @IsOptional()
  @IsString()
  @MinLength(TRAINER_SECURITY_BOUNDS.NEW_PASSWORD_MIN)
  @MaxLength(TRAINER_SECURITY_BOUNDS.PASSWORD_MAX)
  confirmPassword?: string;
}
