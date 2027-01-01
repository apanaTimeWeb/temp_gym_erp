// RESPONSIBILITY: Exposes CQRS write endpoints PATCH /api/v1/superadmin/profile/password and PATCH /api/v1/superadmin/profile/2fa (Rules 12, 48, 83, 103, 116).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> Idempotency-Key -> Orchestrator -> strict ApiSuccess envelope + X-Cache: IDEMPOTENCY_HIT.

import { Body, Controller, Headers, HttpCode, HttpStatus, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminAccountSecurityToggleTwoFactorDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-dto/superadmin-account-security-toggle-two-factor.dto';
import { SuperadminAccountSecurityUpdatePasswordDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-dto/superadmin-account-security-update-password.dto';
import { SuperadminAccountSecurityUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-exceptions/superadmin-account-security.exceptions';
import { SuperadminAccountSecurityOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-orchestrator.service';

import type { SuperadminSecurityProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/**
 * Command controller matching frontend SUPERADMIN_ACCOUNT_SECURITY_API 1:1.
 * Read endpoint GET /api/v1/superadmin/profile/security is served by SuperadminAccountSecurityQueryController.
 */
@ApiTags('Superadmin — Account Security')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/profile')
export class SuperadminAccountSecurityCommandController {
  constructor(private readonly orchestrator: SuperadminAccountSecurityOrchestratorService) {}

  /** Updates the authenticated Superadmin password idempotently and revokes all other active device sessions. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('password')
  @ApiOperation({ summary: 'Update authenticated Superadmin password' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password updated successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation or unchanged password.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Current password incorrect.' })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different payload.',
  })
  async updatePassword(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminAccountSecurityUpdatePasswordDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) {
      throw new SuperadminAccountSecurityUnauthenticatedException();
    }
    const result = await this.orchestrator.updatePassword(
      actor.userId,
      actor.deviceSessionId,
      dto,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }

  /** Toggles Two-Factor Authentication status after password confirmation and returns updated profile. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('2fa')
  @ApiOperation({ summary: 'Enable or disable Two-Factor Authentication (password confirmed)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: '2FA flag updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Password incorrect.' })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different payload.',
  })
  async toggleTwoFactor(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminAccountSecurityToggleTwoFactorDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    success: true;
    message: string;
    data: SuperadminSecurityProfileWireData;
    requestId: string;
  }> {
    if (!actor) {
      throw new SuperadminAccountSecurityUnauthenticatedException();
    }
    const result = await this.orchestrator.toggleTwoFactor(
      actor.userId,
      dto,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
