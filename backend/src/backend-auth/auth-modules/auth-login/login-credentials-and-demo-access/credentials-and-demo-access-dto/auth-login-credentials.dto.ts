// RESPONSIBILITY: Validates POST /api/v1/auth/login credentials matching frontend AuthLoginCredentialsSchema (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> AuthLoginCredentialsDto -> AuthLoginOrchestratorService.

import { ApiProperty } from '@nestjs/swagger';

import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { AUTH_LOGIN_PASSWORD_MIN_LENGTH } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-constants/auth-login-credentials-and-demo-access.constants';

/** Login credentials DTO aligned 1:1 with frontend AuthLoginCredentialsSchema (maxLength 254 email). */
export class AuthLoginCredentialsDto {
  @ApiProperty({
    description: 'Account email address',
    maxLength: 254,
    example: 'admin@gymerp.com',
  })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    description: 'Account password',
    minLength: AUTH_LOGIN_PASSWORD_MIN_LENGTH,
    maxLength: 128,
  })
  @IsString()
  @MinLength(AUTH_LOGIN_PASSWORD_MIN_LENGTH)
  @MaxLength(128)
  password!: string;
}
