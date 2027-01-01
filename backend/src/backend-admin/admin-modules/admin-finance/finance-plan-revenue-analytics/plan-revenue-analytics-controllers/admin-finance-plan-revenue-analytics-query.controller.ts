// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/plans/fetchPlanRevenue (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { PlanRevenueRecordResponseDto } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-dto/admin-finance-plan-revenue-analytics-response.dto';
import { PlanRevenueQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-dto/admin-finance-plan-revenue-analytics.dto';
import { PlanRevenueUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-exceptions/admin-finance-plan-revenue-analytics.exceptions';
import { formatPlanRevenueAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-mappers/admin-finance-plan-revenue-analytics-rag.mapper';
import { AdminFinancePlanRevenueAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-services/admin-finance-plan-revenue-analytics-query.service';

import type { PlanRevenueListResult } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-types/admin-finance-plan-revenue-analytics.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning strictly `GET /api/v1/admin/plans/fetchPlanRevenue`. */
@ApiTags('Admin — Finance Plan Revenue Analytics')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/plans')
export class AdminFinancePlanRevenueAnalyticsQueryController {
  constructor(private readonly queryService: AdminFinancePlanRevenueAnalyticsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PlanRevenueListResult | string>((payload) =>
    typeof payload === 'string'
      ? payload
      : formatPlanRevenueAsRag(payload.data),
  )
  @Get('fetchPlanRevenue')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch membership plan revenue attribution analytics (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: [PlanRevenueRecordResponseDto] })
  async fetchPlanRevenue(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: PlanRevenueQueryDto,
  ): Promise<PlanRevenueListResult | string> {
    if (!actor) throw new PlanRevenueUnauthenticatedException();
    return this.queryService.fetchPlanRevenue(query);
  }
}
