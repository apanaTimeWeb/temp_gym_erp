// RESPONSIBILITY: Thin read-only HTTP controller for GET /api/v1/manager/dashboard/stats with RAG projection (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<ManagerDashboardOverviewStatsWire> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { DashboardOverviewStatsQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-dto/manager-dashboard-overview-query.dto';
import { ManagerDashboardOverviewStatsResponseDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-dto/manager-dashboard-overview-response.dto';
import { DashboardOverviewUnauthenticatedException } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions';
import { mapDashboardOverviewToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-rag.mapper';
import { ManagerDashboardOverviewQueryService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview-query.service';

import type { ManagerDashboardOverviewStatsWire } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/manager/dashboard/stats 1:1. */
@ApiTags('Manager — Dashboard Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/dashboard')
export class ManagerDashboardOverviewQueryController {
  constructor(private readonly queryService: ManagerDashboardOverviewQueryService) {}

  /** Fetches aggregated branch KPIs, settled revenue charts, and recent summary slices (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ManagerDashboardOverviewStatsWire>(mapDashboardOverviewToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch aggregated manager dashboard overview stats' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerDashboardOverviewStatsResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid custom date range.' })
  async fetchStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: DashboardOverviewStatsQueryDto,
  ): Promise<ManagerDashboardOverviewStatsWire> {
    if (!actor) throw new DashboardOverviewUnauthenticatedException();
    return this.queryService.getStats(query);
  }
}
