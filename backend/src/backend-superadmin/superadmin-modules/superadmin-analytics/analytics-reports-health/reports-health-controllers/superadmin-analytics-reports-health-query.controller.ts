// RESPONSIBILITY: Exposes read-only endpoint GET /api/v1/superadmin/reports/health with RAG support (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ApiSuccess<TenantHealthScoreWire[]> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminHealthReportQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-dto/superadmin-analytics-reports-health-query.dto';
import { SuperadminHealthUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-exceptions/superadmin-analytics-reports-health.exceptions';
import { mapHealthReportToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-mappers/superadmin-analytics-reports-health-rag.mapper';
import { SuperadminAnalyticsReportsHealthQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-services/superadmin-analytics-reports-health-query.service';

import type { TenantHealthScoreWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-types/superadmin-analytics-reports-health.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller matching SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API 1:1. */
@ApiTags('Superadmin — Tenant Health Report')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/reports')
export class SuperadminAnalyticsReportsHealthQueryController {
  constructor(private readonly queryService: SuperadminAnalyticsReportsHealthQueryService) {}

  /** Returns scored tenant health records sorted riskiest-first (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<TenantHealthScoreWire[]>(mapHealthReportToRag)
  @Get('health')
  @ApiOperation({ summary: 'List gym tenant health scores with search, plan, and date bounds' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant health report loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid date range or filter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listHealthReports(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminHealthReportQueryDto,
  ): Promise<TenantHealthScoreWire[]> {
    if (!actor) {
      throw new SuperadminHealthUnauthenticatedException();
    }
    return this.queryService.listHealthReports(query);
  }
}
