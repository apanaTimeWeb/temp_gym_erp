// RESPONSIBILITY: Validates POST /api/v1/auth/refresh request body (Rules 3, 37, 52, 116).
// FLOW: HTTP JSON body (or HttpOnly cookie fallback) -> AuthSessionRefreshDto -> RefreshService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, MinLength } from 'class-validator';

/** Request DTO accepting refreshToken in body for native mobile clients (web uses HttpOnly cookie — Rule 52). */
export class AuthSessionRefreshDto {
  @ApiPropertyOptional({
    description: 'Opaque refresh token for mobile/API clients (web uses HttpOnly cookie).',
  })
  @IsOptional()
  @IsString()
  @MinLength(16)
  refreshToken?: string;
}
