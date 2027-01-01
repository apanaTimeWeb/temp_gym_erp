// RESPONSIBILITY: CQRS write controller for /api/v1/superadmin/features/flags (Rules 12, 44, 48, 83, 103).
// FLOW: HTTP POST/PATCH/DELETE -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess (idempotent).

import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminFeatureFlagCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-dto/superadmin-features-management-create.dto';
import { SuperadminFeatureFlagUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-dto/superadmin-features-management-update.dto';
import { SuperadminFeatureUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';
import { SuperadminFeaturesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-orchestrator.service';

import type { FeatureFlagWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-types/superadmin-features-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing durable UUIDv4 Idempotency-Key across all 4 flag mutations. */
@ApiTags('Superadmin — Platform Features Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/features')
export class SuperadminFeaturesManagementCommandController {
  constructor(private readonly orchestrator: SuperadminFeaturesManagementOrchestratorService) {}

  /** Creates a global feature flag idempotently with optional canary gym overrides. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('flags')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Create a global feature flag' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Feature flag created.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate flag key.' })
  async createFlag(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminFeatureFlagCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: FeatureFlagWire; requestId: string }> {
    if (!actor) throw new SuperadminFeatureUnauthenticatedException();
    const result = await this.orchestrator.createFlag(dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Updates flag metadata, global toggle state, or canary rollout tenant IDs idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('flags/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update feature flag metadata or canary rollout gyms' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Feature flag updated.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Feature flag not found.' })
  async updateFlag(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminFeatureFlagUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: FeatureFlagWire; requestId: string }> {
    if (!actor) throw new SuperadminFeatureUnauthenticatedException();
    const result = await this.orchestrator.updateFlag(id, dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Toggles a global feature flag state atomically under row lock. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('flags/:id/toggle')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Toggle global enabled state of a feature flag' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Feature flag toggled.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Feature flag not found.' })
  async toggleFlag(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: FeatureFlagWire; requestId: string }> {
    if (!actor) throw new SuperadminFeatureUnauthenticatedException();
    const result = await this.orchestrator.toggleFlag(id, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes a global flag and its per-gym overrides, returning data: null. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete('flags/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Soft-delete a global feature flag and its canary overrides' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Feature flag soft-deleted (data: null).' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Feature flag not found.' })
  async deleteFlag(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminFeatureUnauthenticatedException();
    const result = await this.orchestrator.deleteFlag(id, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
