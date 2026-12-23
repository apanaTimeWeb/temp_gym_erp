// RESPONSIBILITY: Validates optional POST /api/v1/auth/logout request body (Rules 15, 29, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> AuthLogoutRequestDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Optional payload permitting refresh-token-based session termination when cookies are absent. */
export class AuthLogoutRequestDto {
  @ApiPropertyOptional({
    description:
      'Optional refresh token used to revoke the session when access token is absent or expired.',
    maxLength: 2048,
  })
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(2048)
  refreshToken?: string;
}
