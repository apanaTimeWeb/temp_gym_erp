// RESPONSIBILITY: Exposes CQRS read endpoints GET /api/v1/superadmin/saas-billing/coupons and /:id/redemptions (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ResponseInterceptor.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminCouponsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-dto/superadmin-billing-coupons-list-query.dto';
import { SuperadminCouponUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-exceptions/superadmin-billing-coupons-management.exceptions';
import { mapCouponsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-mappers/superadmin-billing-coupons-management-rag.mapper';
import { SuperadminBillingCouponsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-services/superadmin-billing-coupons-query.service';

import type {
  CouponRedemptionWireItem,
  CouponWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller matching SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API read routes 1:1. */
@ApiTags('Superadmin — Billing Coupons')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/saas-billing/coupons')
export class SuperadminBillingCouponsQueryController {
  constructor(private readonly queryService: SuperadminBillingCouponsQueryService) {}

  /** Returns filtered paginated SaaS promo coupons (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CouponWireItem[]>(mapCouponsToRag)
  @Get()
  @ApiOperation({ summary: 'List SaaS billing coupons with search, status, KPI, and date filters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupons loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listCoupons(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminCouponsListQueryDto,
  ): Promise<{ data: CouponWireItem[]; meta: PaginationMeta; message: string }> {
    if (!actor) throw new SuperadminCouponUnauthenticatedException();
    return this.queryService.listCoupons(query);
  }

  /** Returns immutable redemption ledger rows for one coupon UUID. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get(':id/redemptions')
  @ApiOperation({ summary: 'List redemption history for one SaaS coupon' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupon redemptions loaded.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Coupon not found.' })
  async listRedemptions(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CouponRedemptionWireItem[]> {
    if (!actor) throw new SuperadminCouponUnauthenticatedException();
    return this.queryService.listRedemptions(id);
  }
}
