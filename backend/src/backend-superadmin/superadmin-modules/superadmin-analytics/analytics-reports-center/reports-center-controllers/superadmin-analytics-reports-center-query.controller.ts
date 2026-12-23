// RESPONSIBILITY: Exposes read-only endpoint GET /api/v1/superadmin/reports/revenue with RAG support (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ApiSuccess<RevenueRowWire[]> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminReportsRevenueQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-dto/superadmin-analytics-reports-center-query.dto';
import { SuperadminReportsCenterUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-exceptions/superadmin-analytics-reports-center.exceptions';
import { mapRevenueReportToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-mappers/superadmin-analytics-reports-center-rag.mapper';
import { SuperadminAnalyticsReportsCenterQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-services/superadmin-analytics-reports-center-query.service';

import type { RevenueRowWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning GET /superadmin/reports/revenue (matches FE SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.REVENUE 1:1). */
@ApiTags('Superadmin — Reports Center')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/reports')
export class SuperadminAnalyticsReportsCenterQueryController {
  constructor(private readonly queryService: SuperadminAnalyticsReportsCenterQueryService) {}

  /** Returns monthly SaaS revenue, new/cancelled revenue, net revenue, and tenant counts (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<RevenueRowWire[]>(mapRevenueReportToRag)
  @Get('revenue')
  @ApiOperation({ summary: 'List monthly SaaS revenue report breakdown by date range' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Revenue report loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid date range or preset.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listRevenueReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminReportsRevenueQueryDto,
  ): Promise<RevenueRowWire[]> {
    if (!actor) {
      throw new SuperadminReportsCenterUnauthenticatedException();
    }
    return this.queryService.listRevenueReport(query);
  }
}
