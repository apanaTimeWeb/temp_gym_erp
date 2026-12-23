// RESPONSIBILITY: Exposes CQRS idempotent write endpoints for SaaS coupon CRUD, status toggle, and restore (Rules 12, 48, 83, 103).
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
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  SuperadminCouponCreateDto,
  SuperadminCouponUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-mutation.dto';
import { SuperadminCouponStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-status.dto';
import { SuperadminCouponUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-exceptions/superadmin-billing-coupons-management.exceptions';
import { SuperadminBillingCouponsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-services/superadmin-billing-coupons-orchestrator.service';

import type { CouponWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

function requireActorId(actor: AuthenticatedActor | undefined): string {
  if (!actor) throw new SuperadminCouponUnauthenticatedException();
  return actor.userId;
}

/** Command controller matching SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API write routes 1:1. */
@ApiTags('Superadmin — Billing Coupons')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/saas-billing/coupons')
export class SuperadminBillingCouponsCommandController {
  constructor(private readonly orchestrator: SuperadminBillingCouponsOrchestratorService) {}

  /** Creates a new SaaS promo coupon idempotently (201 Created). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiOperation({ summary: 'Create a SaaS promo coupon' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Coupon created.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate code or key mismatch.' })
  async createCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminCouponCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CouponWireItem; requestId: string }> {
    const result = await this.orchestrator.createCoupon(requireActorId(actor), dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an active SaaS coupon idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id')
  @ApiOperation({ summary: 'Update SaaS coupon fields' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async updateCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminCouponUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CouponWireItem; requestId: string }> {
    const result = await this.orchestrator.updateCoupon(
      requireActorId(actor),
      id,
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Toggles coupon status strictly between ACTIVE and INACTIVE. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id/status')
  @ApiOperation({ summary: 'Toggle coupon ACTIVE/INACTIVE status' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async updateStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminCouponStatusDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CouponWireItem; requestId: string }> {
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

  /** Soft-deletes a SaaS coupon returning data: null. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a SaaS coupon' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async deleteCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    const result = await this.orchestrator.deleteCoupon(requireActorId(actor), id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Restores a soft-deleted SaaS coupon idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted SaaS coupon' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async restoreCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CouponWireItem; requestId: string }> {
    const result = await this.orchestrator.restoreCoupon(requireActorId(actor), id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
