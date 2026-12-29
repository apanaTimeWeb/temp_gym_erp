// RESPONSIBILITY: Thin mutating controller for POST /api/v1/admin/adminProfile/{updateProfile,updatePassword} (Rules 103, Gate 7 HttpStatus).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminPasswordResponseDto,
  AdminProfileResponseDto,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-dto/admin-profile-overview-response.dto';
import {
  UpdateAdminPasswordDto,
  UpdateAdminProfileDto,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-dto/admin-profile-overview.dto';
import { AdminProfileUnauthenticatedException } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-exceptions/admin-profile-overview.exceptions';
import { AdminProfileOverviewOrchestratorService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-orchestrator.service';

import type {
  AdminPasswordResult,
  AdminProfileResult,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Command controller owning strictly `POST /api/v1/admin/adminProfile/{updateProfile,updatePassword}`. */
@ApiTags('Admin — Profile Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/adminProfile')
export class AdminProfileOverviewCommandController {
  constructor(private readonly orchestrator: AdminProfileOverviewOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('updateProfile')
  @HttpCode(HttpStatus.OK)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key' })
  @ApiOperation({ summary: 'Update authenticated admin profile name and phone (idempotent)' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminProfileResponseDto })
  async updateProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() body: UpdateAdminProfileDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminProfileResult> {
    if (!actor) throw new AdminProfileUnauthenticatedException();
    const outcome = await this.orchestrator.updateProfile(actor, body, idempotencyKey ?? altIdempotencyKey);
    res.status(outcome.statusCode);
    if (outcome.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return outcome.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('updatePassword')
  @HttpCode(HttpStatus.OK)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key' })
  @ApiOperation({ summary: 'Rotate admin password and revoke other active sessions (idempotent, returns data: null)' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminPasswordResponseDto })
  async updatePassword(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() body: UpdateAdminPasswordDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminPasswordResult> {
    if (!actor) throw new AdminProfileUnauthenticatedException();
    const outcome = await this.orchestrator.updatePassword(actor, body, idempotencyKey ?? altIdempotencyKey);
    res.status(outcome.statusCode);
    if (outcome.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return outcome.body;
  }
}
