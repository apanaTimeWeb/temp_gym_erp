// RESPONSIBILITY: Thin CQRS command controller exposing 3-step OTP password reset under /api/v1/auth/password-reset (Rules 12, 44, 48, 116).
// FLOW: HTTP POST -> RateLimitTier(PUBLIC_AUTH) -> ValidationPipe -> AuthPasswordResetOrchestratorService -> ApiSuccess<T>.

import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Public } from '@/core/decorators/roles.decorator';

import {
  AuthPasswordResetConfirmDto,
  AuthPasswordResetRequestDto,
  AuthPasswordResetVerifyDto,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-dto/auth-password-reset-otp-recovery.dto';
import { AuthPasswordResetOrchestratorService } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-services/auth-password-reset-orchestrator.service';

import type {
  PasswordResetRequestPayload,
  PasswordResetVerifyPayload,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-types/auth-password-reset-otp-recovery.types';
import type { ApiSuccess } from '@/core/types/api-response.types';

/** Public command controller for self-service OTP password recovery. */
@ApiTags('Auth — Password Reset')
@Controller('auth/password-reset')
export class AuthPasswordResetCommandController {
  constructor(private readonly orchestrator: AuthPasswordResetOrchestratorService) {}

  /** Requests a 6-digit password reset OTP with uniform non-enumerating response. */
  @Public()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH)
  @HttpCode(HttpStatus.OK)
  @Post('request')
  @ApiOperation({ summary: 'Request a 6-digit password reset OTP (non-enumerating)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Uniform acceptance response.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid email format.' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded.' })
  async request(
    @Body() dto: AuthPasswordResetRequestDto,
  ): Promise<ApiSuccess<PasswordResetRequestPayload>> {
    return this.orchestrator.requestOtp(dto.email);
  }

  /** Verifies the 6-digit OTP and issues a short-lived single-use reset token. */
  @Public()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH)
  @HttpCode(HttpStatus.OK)
  @Post('verify')
  @ApiOperation({ summary: 'Verify 6-digit password reset OTP and issue short-lived reset token' })
  @ApiResponse({ status: HttpStatus.OK, description: 'OTP verified; reset token issued.' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'OTP invalid, expired, or attempt limit exceeded.',
  })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded.' })
  async verify(
    @Body() dto: AuthPasswordResetVerifyDto,
  ): Promise<ApiSuccess<PasswordResetVerifyPayload>> {
    return this.orchestrator.verifyOtp(dto.email, dto.otpCode);
  }

  /** Updates the user password and atomically revokes all active device sessions and refresh tokens. */
  @Public()
  @RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_AUTH)
  @HttpCode(HttpStatus.OK)
  @Post('confirm')
  @ApiOperation({ summary: 'Set new password and revoke all active device sessions' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password updated and sessions revoked.' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Reset token invalid, expired, or already consumed.',
  })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded.' })
  async confirm(@Body() dto: AuthPasswordResetConfirmDto): Promise<ApiSuccess<null>> {
    return this.orchestrator.confirmReset(dto.email, dto.resetToken, dto.newPassword);
  }
}
