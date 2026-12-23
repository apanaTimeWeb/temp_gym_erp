// RESPONSIBILITY: Exposes read-only endpoints matching SUPERADMIN_DASHBOARD_OVERVIEW_API 1:1 (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryService -> ResponseInterceptor (JSON or RAG markdown).

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminDashboardOverviewQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-dto/superadmin-dashboard-overview-query.dto';
import { SuperadminDashboardUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview.exceptions';
import { mapDashboardOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview-rag.mapper';
import { SuperadminDashboardOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview-query.service';

import type { SuperadminDashboardApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning GET /api/v1/superadmin/dashboard and /metrics. */
@ApiTags('Superadmin — Dashboard Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/dashboard')
export class SuperadminDashboardOverviewQueryController {
  constructor(private readonly queryService: SuperadminDashboardOverviewQueryService) {}

  /** Static metrics endpoint returning the same live SuperadminDashboardApiData contract. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SuperadminDashboardApiDataWire>(mapDashboardOverviewToRag)
  @Get('metrics')
  @ApiOperation({ summary: 'Get platform SaaS dashboard metrics snapshot (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard metrics loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async getDashboardMetrics(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminDashboardOverviewQueryDto,
  ): Promise<SuperadminDashboardApiDataWire> {
    if (!actor) throw new SuperadminDashboardUnauthenticatedException();
    return this.queryService.getDashboard(query);
  }

  /** Primary overview endpoint supporting range/startDate/endDate presets and ?format=rag. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SuperadminDashboardApiDataWire>(mapDashboardOverviewToRag)
  @Get()
  @ApiOperation({ summary: 'Get SaaS platform overview KPIs, charts, and recent onboards' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard overview loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid date range.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async getDashboard(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminDashboardOverviewQueryDto,
  ): Promise<SuperadminDashboardApiDataWire> {
    if (!actor) throw new SuperadminDashboardUnauthenticatedException();
    return this.queryService.getDashboard(query);
  }
}
