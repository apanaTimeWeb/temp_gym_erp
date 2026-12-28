// RESPONSIBILITY: Exposes CQRS write endpoint POST /api/v1/auth/login with Idempotency-Key support (Rules 12, 44, 48, 52, 103, 116).
// FLOW: HTTP POST -> RateLimitTier(PUBLIC_AUTH) -> Idempotency-Key -> AuthLoginOrchestratorService -> ApiSuccess<AuthLoginResponsePayload>.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import { AuthLoginCredentialsDto } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-dto/auth-login-credentials.dto';
import { AuthLoginOrchestratorService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-orchestrator.service';

import type { AuthLoginResponsePayload } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-types/auth-login-credentials-and-demo-access.types';
import type { Response } from 'express';

/** Command controller handling credential sign-in (matches frontend /auth/login 1:1). */
@ApiTags('Auth — Login')
@Controller('auth')
export class AuthLoginCommandController {
  constructor(private readonly orchestrator: AuthLoginOrchestratorService) {}

  /** Authenticates email/password idempotently and returns compact access JWT, rotating refresh token, and sanitized user. */
  @Public()
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH)
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOperation({ summary: 'Authenticate with email and password' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated successfully.' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Validation or Idempotency-Key error.',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid credentials.' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Account is inactive or has no active workspace access.',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different credentials.',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Account temporarily locked or rate limited.',
  })
  async login(
    @Body() dto: AuthLoginCredentialsDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthLoginResponsePayload> {
    const result = await this.orchestrator.login(dto, idempotencyKey ?? altIdempotencyKey);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.payload;
  }
}
