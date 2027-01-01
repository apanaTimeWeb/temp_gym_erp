// RESPONSIBILITY: Thin read-only HTTP controller for coupons list, KPIs, and branch refs with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminCouponsFormatQueryDto,
  AdminCouponsListQueryDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-dto/admin-billing-coupons-management-query.dto';
import {
  CouponBranchRefResponseDto,
  CouponResponseDto,
  CouponsKpiResponseDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-dto/admin-billing-coupons-management-response.dto';
import { CouponsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-exceptions/admin-billing-coupons-management.exceptions';
import {
  mapCouponBranchesToRag,
  mapCouponsKpisToRag,
  mapCouponsListToRag,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-mappers/admin-billing-coupons-management-rag.mapper';
import { AdminBillingCouponsManagementQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-services/admin-billing-coupons-management-query.service';

import type {
  CouponBranchRefWire,
  CouponsKpiWire,
  CouponsListResult,
  CouponWire,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static routes registered before root list). */
@ApiTags('Admin — Billing Coupons Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/coupons')
export class AdminBillingCouponsManagementQueryController {
  constructor(private readonly queryService: AdminBillingCouponsManagementQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CouponsKpiWire>(mapCouponsKpisToRag)
  @Get('kpis')
  @ApiOperation({ summary: 'Fetch coupon KPIs backed by real unreversed coupon_redemptions' })
  @ApiResponse({ status: HttpStatus.OK, type: CouponsKpiResponseDto })
  async fetchKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminCouponsFormatQueryDto,
  ): Promise<CouponsKpiWire> {
    if (!actor) throw new CouponsUnauthenticatedException();
    return this.queryService.fetchKpis();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CouponBranchRefWire[]>(mapCouponBranchesToRag)
  @Get('branch-references')
  @ApiOperation({ summary: 'List active gym branch references for coupon assignment' })
  @ApiResponse({ status: HttpStatus.OK, type: [CouponBranchRefResponseDto] })
  async fetchBranchReferences(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminCouponsFormatQueryDto,
  ): Promise<CouponBranchRefWire[]> {
    if (!actor) throw new CouponsUnauthenticatedException();
    return this.queryService.fetchBranchReferences();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CouponWire[]>(mapCouponsListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated gym coupons with tenant-timezone expiry status' })
  @ApiResponse({ status: HttpStatus.OK, type: [CouponResponseDto] })
  async fetchCoupons(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminCouponsListQueryDto,
  ): Promise<CouponsListResult> {
    if (!actor) throw new CouponsUnauthenticatedException();
    return this.queryService.fetchCoupons(query);
  }
}
