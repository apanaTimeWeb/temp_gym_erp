// RESPONSIBILITY: Exposes CQRS write endpoint POST /api/v1/auth/login (Rules 12, 44, 48, 52, 116).
// FLOW: HTTP POST -> RateLimitTier(PUBLIC_AUTH) -> AuthLoginOrchestratorService -> ApiSuccess<AuthLoginResponsePayload>.

import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import { AuthLoginCredentialsDto } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-dto/auth-login-credentials.dto';
import { AuthLoginOrchestratorService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-orchestrator.service';

import type { AuthLoginResponsePayload } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-types/auth-login-credentials-and-demo-access.types';

/** Command controller handling credential sign-in (matches frontend /auth/login 1:1). */
@ApiTags('Auth — Login')
@Controller('auth')
export class AuthLoginCommandController {
  constructor(private readonly orchestrator: AuthLoginOrchestratorService) {}

  /** Authenticates email/password and returns compact access JWT, rotating refresh token, and sanitized user. */
  @Public()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH)
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOperation({ summary: 'Authenticate with email and password' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid credentials.' })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Account temporarily locked or rate limited.',
  })
  async login(@Body() dto: AuthLoginCredentialsDto): Promise<AuthLoginResponsePayload> {
    return this.orchestrator.login(dto);
  }
}
