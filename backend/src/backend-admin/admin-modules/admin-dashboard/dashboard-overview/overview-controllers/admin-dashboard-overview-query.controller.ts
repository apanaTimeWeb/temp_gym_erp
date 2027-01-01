// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/dashboard/fetchDashboardStats (Gate 7 HttpStatus enum, Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { DashboardStatsResponseDto } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-dto/admin-dashboard-overview-response.dto';
import { DashboardStatsQueryDto } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-dto/admin-dashboard-overview.dto';
import { DashboardUnauthenticatedException } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions';
import { AdminDashboardOverviewQueryService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview-query.service';

import type { DashboardStatsResult } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/dashboard/fetchDashboardStats`. */
@ApiTags('Admin — Dashboard Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/dashboard')
export class AdminDashboardOverviewQueryController {
  constructor(private readonly queryService: AdminDashboardOverviewQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('fetchDashboardStats')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch real tenant dashboard KPIs, Rule 118 P&L, trends, leaderboard, and alerts (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: DashboardStatsResponseDto })
  async fetchDashboardStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: DashboardStatsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DashboardStatsResult | string> {
    if (!actor) throw new DashboardUnauthenticatedException();
    const result = await this.queryService.fetchDashboardStats(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
