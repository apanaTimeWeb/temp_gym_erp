// RESPONSIBILITY: Exposes CQRS write endpoint POST /api/v1/auth/logout with bearer/refresh revocation & idempotency (Rules 12, 44, 48, 52, 103).
// FLOW: HTTP POST -> RateLimitTier -> Idempotency-Key -> Orchestrator -> strict ApiSuccess<null>.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { AUTH_SESSION_COOKIES } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import { AuthLogoutRequestDto } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-dto/auth-logout-session-termination.dto';
import { AuthLogoutOrchestratorService } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-services/auth-logout-orchestrator.service';

import type { Response } from 'express';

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

/** Command controller matching frontend AUTH_LOGOUT_SESSION_TERMINATION_API.BACKEND_LOGOUT (/api/v1/auth/logout). */
@ApiTags('Auth — Logout')
@ApiBearerAuth()
@Controller('auth')
export class AuthLogoutCommandController {
  constructor(private readonly orchestrator: AuthLogoutOrchestratorService) {}

  /** Revokes the verified device session, refresh tokens, and push devices; returns data: null. */
  @Public()
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH_REFRESH)
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  @ApiOperation({ summary: 'Terminate active device session and revoke refresh tokens' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Logged out successfully.' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Missing or invalid Idempotency-Key.',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different payload.',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Rate limit exceeded.',
  })
  async logout(
    @Body() dto: AuthLogoutRequestDto | undefined,
    @Headers(HTTP_HEADERS.AUTHORIZATION) authorizationHeader: string | undefined,
    @Headers('cookie') cookieHeader: string | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    const refreshToken =
      dto?.refreshToken ?? readCookieValue(cookieHeader, AUTH_SESSION_COOKIES.REFRESH_TOKEN);
    const result = await this.orchestrator.logout({
      authorizationHeader,
      refreshToken,
      idempotencyKey: idempotencyKey ?? altIdempotencyKey,
    });
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
