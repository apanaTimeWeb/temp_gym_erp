// RESPONSIBILITY: Exposes CQRS write endpoints POST /api/v1/auth/refresh and retired 410 set-cookie routes (Rules 12, 44, 48, 52, 116).
// FLOW: HTTP POST -> cookie/body refreshToken -> AuthSessionOrchestratorService -> rotated token pair.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { AUTH_SESSION_COOKIES } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import { AuthSessionRefreshDto } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-dto/auth-session-refresh.dto';
import { AuthSessionSetCookieRetiredException } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';

import type { AuthSessionRefreshPayload } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';

function readCookieValue(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }
  for (const part of cookieHeader.split(';')) {
    const [key, ...rest] = part.split('=');
    if (key?.trim() === name) {
      const value = rest.join('=').trim();
      return value.length > 0 ? decodeURIComponent(value) : undefined;
    }
  }
  return undefined;
}

/** Command controller handling refresh rotation and retired direct cookie-write routes. */
@ApiTags('Auth — Session')
@Controller('auth')
export class AuthSessionCommandController {
  constructor(private readonly orchestrator: AuthSessionOrchestratorService) {}

  /** Rotates refresh token and issues a new short-lived access JWT (Rule 52). */
  @Public()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH_REFRESH)
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh access JWT' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tokens rotated successfully.' })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid, expired, or reused token.',
  })
  async refresh(
    @Body() dto: AuthSessionRefreshDto,
    @Headers('cookie') cookieHeader: string | undefined,
  ): Promise<AuthSessionRefreshPayload> {
    const rawToken =
      dto.refreshToken ?? readCookieValue(cookieHeader, AUTH_SESSION_COOKIES.REFRESH_TOKEN);
    return this.orchestrator.refreshSession(rawToken);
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
