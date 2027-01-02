// RESPONSIBILITY: Exposes CQRS write endpoints POST /api/v1/auth/refresh (with Bearer/body/cookie + Idempotency-Key) and retired 410 set-cookie routes (Rules 12, 44, 48, 52, 103, 116).
// FLOW: HTTP POST -> Authorization Bearer / body / cookie -> Idempotency-Key -> AuthSessionOrchestratorService -> rotated token pair.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res, UnauthorizedException } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { AUTH_SESSION_COOKIES } from '@/core/constants/auth.roles.constants';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Public } from '@/core/decorators/roles.decorator';

import { AuthSessionRefreshDto } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-dto/auth-session-refresh.dto';
import { AuthSessionSwitchContextDto } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-dto/auth-session-switch-context.dto';
import { AuthSessionSetCookieRetiredException } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthSessionContextService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-context.service';
import {
  AuthMfaVerifyDto,
  AuthSessionMfaService,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-mfa.service';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';

import type {
  AuthSessionRefreshPayload,
  AuthSessionSwitchContextPayload,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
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
  constructor(
    private readonly orchestrator: AuthSessionOrchestratorService,
    private readonly contextService: AuthSessionContextService,
    private readonly mfaService: AuthSessionMfaService,
  ) {}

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

  /** Switches the authenticated session's active gym or branch and issues rotated tokens (Rule 52 & 103). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('switch-context')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Switch active gym or branch context for multi-branch/multi-gym users' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Context switched and tokens rotated.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Caller lacks access to target gym/branch.' })
  async switchContext(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: AuthSessionSwitchContextDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionSwitchContextPayload> {
    if (!actor) {
      throw new UnauthorizedException({
        message: 'Authentication token is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    const result = await this.contextService.switchContext(
      actor,
      dto,
      idempotencyKey ?? altIdempotencyKey,
    );
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.payload;
  }

  /** Generates an encrypted pending TOTP MFA secret and otpauth:// URI for authenticator apps. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('mfa/enroll')
  @ApiOperation({ summary: 'Enroll authenticated user in RFC 6238 TOTP MFA' })
  async enrollMfa(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<{ secret: string; otpauthUri: string; mfaEnabled: boolean }> {
    if (!actor) {
      throw new UnauthorizedException({
        message: 'Authentication token is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    return this.mfaService.enroll(actor);
  }

  /** Verifies pending TOTP code and enables MFA on the caller account. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('mfa/enable')
  @ApiOperation({ summary: 'Verify pending TOTP code and enable MFA' })
  async enableMfa(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: AuthMfaVerifyDto,
  ): Promise<{ mfaEnabled: true }> {
    if (!actor) {
      throw new UnauthorizedException({
        message: 'Authentication token is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    return this.mfaService.enable(actor, dto.totpCode);
  }

  /** Verifies active TOTP code and disables MFA on the caller account. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('mfa/disable')
  @ApiOperation({ summary: 'Verify current TOTP code and disable MFA' })
  async disableMfa(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: AuthMfaVerifyDto,
  ): Promise<{ mfaEnabled: false }> {
    if (!actor) {
      throw new UnauthorizedException({
        message: 'Authentication token is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    return this.mfaService.disable(actor, dto.totpCode);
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
