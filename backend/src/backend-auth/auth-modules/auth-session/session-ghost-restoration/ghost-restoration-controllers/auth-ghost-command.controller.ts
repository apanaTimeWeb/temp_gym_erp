// RESPONSIBILITY: Exposes real POST /api/v1/auth/exit-ghost-login (+ exit_ghost_login alias) revoking ghost sessions & restoring cookies (BUG-0255).
// FLOW: HTTP POST (impersonated JWT) -> Idempotency-Key -> AuthGhostOrchestratorService -> revoke + restore cookies.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AppConfigService } from '@/core/config/app-config.service';
import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import {
  AUTH_SESSION_COOKIES,
  AUTH_SESSION_TTL_SECONDS,
} from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { readCookieValue } from '@/core/utils/cookie.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { AuthGhostRestoreRequestDto } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-dto/auth-session-ghost-restoration.dto';
import { AuthGhostOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-services/auth-ghost-orchestrator.service';

import type { AuthGhostRestoreResult } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-types/auth-session-ghost-restoration.types';
import type { Request, Response } from 'express';

/**
 * Command controller owning real ghost-login revocation, impersonation ledger closeout,
 * and verified HttpOnly cookie restoration back to the original Superadmin session.
 */
@ApiTags('Auth — Ghost Session')
@ApiBearerAuth()
@Controller('auth')
export class AuthGhostCommandController {
  constructor(
    private readonly orchestrator: AuthGhostOrchestratorService,
    private readonly tenantContext: TenantContextService,
    private readonly appConfig: AppConfigService,
  ) {}

  /** Revokes the active ghost impersonation session and restores verified Superadmin cookies if present. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(['exit-ghost-login', 'exit_ghost_login'])
  @ApiOperation({ summary: 'Exit active ghost-login impersonation session and restore Superadmin session' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ghost session revoked and closed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Missing/invalid Idempotency-Key or not impersonating.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async exitGhostLogin(
    @Body() dto: AuthGhostRestoreRequestDto | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthGhostRestoreResult['body']> {
    const actor = this.tenantContext.getActorOrUndefined();
    const origAccess = readCookieValue(
      req.headers.cookie,
      AUTH_SESSION_COOKIES.GHOST_ORIGINAL_ACCESS_TOKEN,
    );
    const origRefresh = readCookieValue(
      req.headers.cookie,
      AUTH_SESSION_COOKIES.GHOST_ORIGINAL_REFRESH_TOKEN,
    );
    const origUser = readCookieValue(req.headers.cookie, AUTH_SESSION_COOKIES.GHOST_ORIGINAL_USER);

    const result = await this.orchestrator.exitGhostSession(
      actor,
      idempotencyKey ?? altIdempotencyKey,
      dto?.reason,
      origAccess,
    );
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }

    const secure = this.appConfig.get('NODE_ENV') === 'production';
    const baseOpts = { path: '/', httpOnly: true, secure, sameSite: 'strict' as const };
    if (result.cookiesRestored && origAccess) {
      res.cookie(AUTH_SESSION_COOKIES.ACCESS_TOKEN, origAccess, {
        ...baseOpts,
        maxAge: AUTH_SESSION_TTL_SECONDS.ACCESS_TOKEN * 1000,
      });
      if (origRefresh) {
        res.cookie(AUTH_SESSION_COOKIES.REFRESH_TOKEN, origRefresh, {
          ...baseOpts,
          maxAge: AUTH_SESSION_TTL_SECONDS.REFRESH_TOKEN * 1000,
        });
      }
      if (origUser) {
        res.cookie(AUTH_SESSION_COOKIES.USER, origUser, {
          ...baseOpts,
          maxAge: AUTH_SESSION_TTL_SECONDS.REFRESH_TOKEN * 1000,
        });
      }
    } else if (origAccess !== undefined) {
      res.clearCookie(AUTH_SESSION_COOKIES.ACCESS_TOKEN, baseOpts);
      res.clearCookie(AUTH_SESSION_COOKIES.REFRESH_TOKEN, baseOpts);
      res.clearCookie(AUTH_SESSION_COOKIES.USER, baseOpts);
    }
    res.clearCookie(AUTH_SESSION_COOKIES.GHOST_ORIGINAL_ACCESS_TOKEN, baseOpts);
    res.clearCookie(AUTH_SESSION_COOKIES.GHOST_ORIGINAL_REFRESH_TOKEN, baseOpts);
    res.clearCookie(AUTH_SESSION_COOKIES.GHOST_ORIGINAL_USER, baseOpts);

    return result.body;
  }
}
