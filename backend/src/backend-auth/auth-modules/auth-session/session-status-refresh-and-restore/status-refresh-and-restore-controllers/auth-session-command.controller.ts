// RESPONSIBILITY: Exposes CQRS write endpoints POST /api/v1/auth/refresh (with Bearer/body/cookie + Idempotency-Key) and retired 410 set-cookie routes (Rules 12, 44, 48, 52, 103, 116).
// FLOW: HTTP POST -> Authorization Bearer / body / cookie -> Idempotency-Key -> AuthSessionOrchestratorService -> rotated token pair.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { AUTH_SESSION_COOKIES } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import { AuthSessionRefreshDto } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-dto/auth-session-refresh.dto';
import { AuthSessionSetCookieRetiredException } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';

import type { AuthSessionRefreshPayload } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';
import type { Response } from 'express';

function readBearerToken(authorizationHeader: string | undefined): string | undefined {
  if (!authorizationHeader?.startsWith(HTTP_HEADERS.BEARER_PREFIX)) {
    return undefined;
  }
  const value = authorizationHeader.slice(HTTP_HEADERS.BEARER_PREFIX.length).trim();
  return value.length > 0 ? value : undefined;
}

function readCookieValue(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }
  for (const part of cookieHeader.split(';')) {
    const [key, ...rest] = part.split('=');
    if (key?.trim() === name) {
      const value = rest.join('=').trim();
      if (value.length === 0) {
        return undefined;
      }
      try {
        return decodeURIComponent(value);
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/** Command controller handling refresh rotation and retired direct cookie-write routes. */
@ApiTags('Auth — Session')
@Controller('auth')
export class AuthSessionCommandController {
  constructor(private readonly orchestrator: AuthSessionOrchestratorService) {}

  /** Rotates refresh token idempotently and issues a new short-lived access JWT (Rule 52 & Rule 103). */
  @Public()
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH_REFRESH)
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh access JWT' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tokens rotated successfully.' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation or Idempotency-Key error.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid, expired, or reused token.',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different refresh token.',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Rate limit exceeded.',
  })
  async refresh(
    @Body() dto: AuthSessionRefreshDto | undefined,
    @Headers(HTTP_HEADERS.AUTHORIZATION) authorizationHeader: string | undefined,
    @Headers('cookie') cookieHeader: string | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionRefreshPayload> {
    const rawToken =
      dto?.refreshToken ??
      readBearerToken(authorizationHeader) ??
      readCookieValue(cookieHeader, AUTH_SESSION_COOKIES.REFRESH_TOKEN);
    const result = await this.orchestrator.refreshSession(
      rawToken,
      idempotencyKey ?? altIdempotencyKey,
    );
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.payload;
  }

  /** Retired cookie-write endpoint returning 410 Gone (parity with frontend contract). */
  @Public()
  @Post(['set-cookie', 'set_cookie'])
  @ApiOperation({ summary: 'Retired endpoint — always returns 410 Gone' })
  @ApiResponse({ status: HttpStatus.GONE, description: 'Endpoint permanently retired.' })
  retiredSetCookie(): never {
    throw new AuthSessionSetCookieRetiredException();
  }
}
