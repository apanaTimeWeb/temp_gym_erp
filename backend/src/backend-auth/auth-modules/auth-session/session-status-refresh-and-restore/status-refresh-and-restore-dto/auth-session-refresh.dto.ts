// RESPONSIBILITY: Validates POST /api/v1/auth/refresh request body (Rules 3, 37, 52, 116).
// FLOW: HTTP JSON body (or Bearer header / HttpOnly cookie fallback) -> AuthSessionRefreshDto -> RefreshService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, MinLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Request DTO accepting refreshToken in body for native mobile clients (web uses Authorization Bearer or HttpOnly cookie — Rule 52). */
export class AuthSessionRefreshDto {
  @ApiPropertyOptional({
    description:
      'Opaque refresh token for mobile/API clients (web uses Bearer or HttpOnly cookie).',
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MinLength(16)
  refreshToken?: string;
}
