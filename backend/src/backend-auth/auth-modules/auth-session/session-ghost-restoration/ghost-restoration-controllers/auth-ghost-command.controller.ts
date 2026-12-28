// RESPONSIBILITY: Exposes documented stub POST /api/v1/auth/exit-ghost-login (+ exit_ghost_login alias) with X-Stub-Response (Rules 44, 48, 81, 103).
// FLOW: HTTP POST (JWT required) -> Idempotency-Key -> AuthGhostOrchestratorService -> ApiSuccess<null> + X-Stub-Response: true.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { AuthGhostRestoreRequestDto } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-dto/auth-session-ghost-restoration.dto';
import { AuthGhostOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-services/auth-ghost-orchestrator.service';

import type { Response } from 'express';

/**
 * Command controller providing parity stub routes for /api/v1/auth/exit-ghost-login and /api/v1/auth/exit_ghost_login.
 * Intentionally emits X-Stub-Response: true until Wave 2 superadmin impersonation audit table lands (Rule 81).
 */
@ApiTags('Auth — Ghost Session')
@ApiBearerAuth()
@Controller('auth')
export class AuthGhostCommandController {
  constructor(
    private readonly orchestrator: AuthGhostOrchestratorService,
    private readonly tenantContext: TenantContextService,
  ) {}

  /** Acknowledges ghost-login exit for authenticated callers with mandatory UUIDv4 Idempotency-Key. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(['exit-ghost-login', 'exit_ghost_login'])
  @ApiOperation({
    summary: 'Documented stub acknowledging exit from ghost-login mode (Wave 2 audit pending)',
  })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Stub acknowledgement emitted (X-Stub-Response: true).',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Missing or invalid Idempotency-Key.',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded.' })
  exitGhostLogin(
    @Body() dto: AuthGhostRestoreRequestDto | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): { success: true; message: string; data: null; requestId: string } {
    const actor = this.tenantContext.getActorOrUndefined();
    const result = this.orchestrator.acknowledgeGhostExit(
      actor?.userId ?? 'unknown',
      idempotencyKey ?? altIdempotencyKey,
      dto?.reason,
    );
    res.setHeader(HTTP_HEADERS.X_STUB_RESPONSE, 'true');
    return result.body;
  }
}
