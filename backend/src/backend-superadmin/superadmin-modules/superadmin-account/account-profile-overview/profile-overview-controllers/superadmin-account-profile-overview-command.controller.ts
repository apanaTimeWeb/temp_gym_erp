// RESPONSIBILITY: Exposes CQRS write endpoints PATCH /api/v1/superadmin/profile and POST /api/v1/superadmin/export-data (Rules 12, 48, 83, 103, 116).
// FLOW: RolesGuard(SUPERADMIN) -> Idempotency-Key -> Orchestrator -> strict ApiSuccess envelope + X-Cache: IDEMPOTENCY_HIT.

import { Body, Controller, Headers, HttpCode, HttpStatus, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminAccountProfileUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-dto/superadmin-account-profile-overview-update.dto';
import { SuperadminAccountProfileUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-exceptions/superadmin-account-profile-overview.exceptions';
import { SuperadminAccountProfileOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-services/superadmin-account-profile-overview-orchestrator.service';

import type { SuperadminAccountProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Command controller matching frontend SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API 1:1. */
@ApiTags('Superadmin — Account Profile')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin')
export class SuperadminAccountProfileOverviewCommandController {
  constructor(private readonly orchestrator: SuperadminAccountProfileOverviewOrchestratorService) {}

  /** Updates the authenticated Superadmin's profile idempotently and returns the updated profile. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('profile')
  @ApiOperation({ summary: 'Update authenticated Superadmin profile details' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Profile updated successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error.' })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different payload.',
  })
  async updateProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminAccountProfileUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    success: true;
    message: string;
    data: SuperadminAccountProfileWireData;
    requestId: string;
  }> {
    if (!actor) {
      throw new SuperadminAccountProfileUnauthenticatedException();
    }
    const result = await this.orchestrator.updateProfile(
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

  /** Starts an asynchronous full-data export via transactional outbox and returns 202 Accepted with data: null. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post('export-data')
  @ApiOperation({ summary: 'Request asynchronous full platform data export (202 Accepted)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.ACCEPTED, description: 'Export job queued.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Missing or invalid key.' })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Idempotency key reused with different payload.',
  })
  async requestFullDataExport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) {
      throw new SuperadminAccountProfileUnauthenticatedException();
    }
    const result = await this.orchestrator.requestFullDataExport(
      actor.userId,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
