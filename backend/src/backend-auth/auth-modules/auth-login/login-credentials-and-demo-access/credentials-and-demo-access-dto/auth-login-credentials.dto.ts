// RESPONSIBILITY: Validates POST /api/v1/auth/login credentials matching frontend AuthLoginCredentialsSchema (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> AuthLoginCredentialsDto -> AuthLoginOrchestratorService.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { AUTH_LOGIN_PASSWORD_MIN_LENGTH } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-constants/auth-login-credentials-and-demo-access.constants';

const trimEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Login credentials DTO aligned 1:1 with frontend AuthLoginCredentialsSchema (maxLength 254 email). */
export class AuthLoginCredentialsDto {
  @ApiProperty({
    description: 'Account email address',
    maxLength: 254,
    example: 'admin@gymerp.com',
  })
  @Transform(trimEmail)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  /** Password is intentionally NOT trimmed so leading/trailing password whitespace stays exact. */
  @ApiProperty({
    description: 'Account password',
    minLength: AUTH_LOGIN_PASSWORD_MIN_LENGTH,
    maxLength: 128,
  })
  @IsString()
  @MinLength(AUTH_LOGIN_PASSWORD_MIN_LENGTH)
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({
    description: 'Optional 6-digit RFC 6238 TOTP code required when mfa_enabled is true.',
    example: '123456',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/^\d{6}$/, { message: 'totpCode must be a 6-digit numeric code.' })
  totpCode?: string;
}
