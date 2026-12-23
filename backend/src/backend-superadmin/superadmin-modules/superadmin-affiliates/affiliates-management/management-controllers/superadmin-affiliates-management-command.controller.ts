// RESPONSIBILITY: Exposes CQRS write endpoints for affiliate CRUD, status toggle, and atomic commission payout (Rules 12, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> Idempotency-Key -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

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
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  SuperadminAffiliateCreateDto,
  SuperadminAffiliateUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-mutation.dto';
import { SuperadminAffiliateStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-status.dto';
import { SuperadminAffiliatesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-orchestrator.service';

import type { AffiliateWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

function requireActorId(actor: AuthenticatedActor | undefined): string {
  if (!actor) {
    throw new UnauthorizedException({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
  return actor.userId;
}

/** Command controller matching SUPERADMIN_AFFILIATES_MANAGEMENT_API write routes 1:1. */
@ApiTags('Superadmin — Affiliates Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/affiliates')
export class SuperadminAffiliatesManagementCommandController {
  constructor(private readonly orchestrator: SuperadminAffiliatesManagementOrchestratorService) {}

  /** Creates a new affiliate partner idempotently (201 Created). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiOperation({ summary: 'Create a new affiliate partner' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Affiliate created.' })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Duplicate referral code/email or key mismatch.',
  })
  async createAffiliate(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminAffiliateCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AffiliateWireItem; requestId: string }> {
    const result = await this.orchestrator.createAffiliate(
      requireActorId(actor),
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an affiliate partner (blank/masked payoutDetails preserve existing secret). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id')
  @ApiOperation({ summary: 'Update affiliate partner fields' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Affiliate updated.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Affiliate not found.' })
  async updateAffiliate(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminAffiliateUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AffiliateWireItem; requestId: string }> {
    const result = await this.orchestrator.updateAffiliate(
      requireActorId(actor),
      id,
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Toggles affiliate status between ACTIVE and INACTIVE. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id/status')
  @ApiOperation({ summary: 'Toggle affiliate ACTIVE/INACTIVE status' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Affiliate status updated.' })
  async updateStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminAffiliateStatusDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AffiliateWireItem; requestId: string }> {
    const result = await this.orchestrator.updateStatus(
      requireActorId(actor),
      id,
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes an affiliate partner returning data=null. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete an affiliate partner' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Affiliate soft-deleted.' })
  async deleteAffiliate(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    const result = await this.orchestrator.deleteAffiliate(
      requireActorId(actor),
      id,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Atomically disburses pending affiliate commission under row lock. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/pay')
  @ApiOperation({ summary: 'Pay pending affiliate commission atomically' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pending commission disbursed.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'No pending payout available.' })
  async payCommission(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AffiliateWireItem; requestId: string }> {
    const result = await this.orchestrator.payCommission(requireActorId(actor), id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
