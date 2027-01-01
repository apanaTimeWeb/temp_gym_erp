// RESPONSIBILITY: Thin command controller for coupon create, toggle, update, and delete mutations (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CouponResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-dto/admin-billing-coupons-management-response.dto';
import {
  CreateCouponDto,
  UpdateCouponDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-dto/admin-billing-coupons-management-write.dto';
import { CouponsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-exceptions/admin-billing-coupons-management.exceptions';
import { AdminBillingCouponsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-services/admin-billing-coupons-management-orchestrator.service';

import type { CouponWire } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 4 coupon mutations (`:id/toggle` before `:id`). */
@ApiTags('Admin — Billing Coupons Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/coupons')
export class AdminBillingCouponsManagementCommandController {
  constructor(private readonly orchestrator: AdminBillingCouponsManagementOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a gym promotional coupon' })
  @ApiResponse({ status: HttpStatus.CREATED, type: CouponResponseDto })
  async createCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateCouponDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CouponWire; requestId: string }> {
    if (!actor) throw new CouponsUnauthenticatedException();
    const result = await this.orchestrator.createCoupon(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/toggle')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Coupon UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Toggle coupon ACTIVE <-> DISABLED (409 if expired)' })
  @ApiResponse({ status: HttpStatus.OK, type: CouponResponseDto })
  async toggleCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CouponWire; requestId: string }> {
    if (!actor) throw new CouponsUnauthenticatedException();
    const result = await this.orchestrator.toggleCoupon(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Coupon UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Update a non-expired coupon without changing active/disabled status' })
  @ApiResponse({ status: HttpStatus.OK, type: CouponResponseDto })
  async updateCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateCouponDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CouponWire; requestId: string }> {
    if (!actor) throw new CouponsUnauthenticatedException();
    const result = await this.orchestrator.updateCoupon(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Coupon UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Soft-delete a coupon preserving immutable redemptions' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupon deleted (data: null).' })
  async deleteCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new CouponsUnauthenticatedException();
    const result = await this.orchestrator.deleteCoupon(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
