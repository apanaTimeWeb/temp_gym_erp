// RESPONSIBILITY: Exposes read-only endpoint GET /api/v1/superadmin/analytics with RAG projection (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ApiSuccess<AnalyticsApiDataWire> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminAnalyticsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-dto/superadmin-analytics-dashboard-query.dto';
import { SuperadminAnalyticsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-exceptions/superadmin-analytics-dashboard.exceptions';
import { mapAnalyticsDashboardToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-mappers/superadmin-analytics-dashboard-rag.mapper';
import { SuperadminAnalyticsDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-services/superadmin-analytics-dashboard-query.service';

import type { AnalyticsApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller matching SUPERADMIN_ANALYTICS_DASHBOARD_API 1:1. */
@ApiTags('Superadmin — Revenue Analytics Dashboard')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/analytics')
export class SuperadminAnalyticsDashboardQueryController {
  constructor(private readonly queryService: SuperadminAnalyticsDashboardQueryService) {}

  /** Returns live SaaS revenue KPIs, monthly series, and plan breakdown (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AnalyticsApiDataWire>(mapAnalyticsDashboardToRag)
  @Get()
  @ApiOperation({ summary: 'Get SaaS platform revenue analytics and monthly trend series' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Analytics metrics loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid date range.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async getRevenueMetrics(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminAnalyticsQueryDto,
  ): Promise<AnalyticsApiDataWire> {
    if (!actor) {
      throw new SuperadminAnalyticsUnauthenticatedException();
    }
    return this.queryService.getRevenueMetrics(query);
  }
}
