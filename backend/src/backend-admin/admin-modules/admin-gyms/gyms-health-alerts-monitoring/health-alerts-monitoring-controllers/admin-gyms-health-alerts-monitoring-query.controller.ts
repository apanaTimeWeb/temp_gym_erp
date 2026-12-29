// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/gym-health-alerts and /summary (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  HealthAlertsSummaryQueryDto,
  ListHealthAlertsQueryDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-dto/admin-gyms-health-alerts-monitoring-query.dto';
import {
  GymHealthAlertResponseDto,
  GymHealthAlertsSummaryResponseDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-dto/admin-gyms-health-alerts-monitoring-response.dto';
import { HealthAlertsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-exceptions/admin-gyms-health-alerts-monitoring.exceptions';
import { AdminGymsHealthAlertsMonitoringQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-services/admin-gyms-health-alerts-monitoring-query.service';

import type {
  GymHealthAlertsListResult,
  GymHealthAlertsSummaryResult,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/gym-health-alerts` and `/summary` (static declared cleanly). */
@ApiTags('Admin — Gym Health Alerts Monitoring')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/gym-health-alerts')
export class AdminGymsHealthAlertsMonitoringQueryController {
  constructor(private readonly queryService: AdminGymsHealthAlertsMonitoringQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('summary')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch active gym health alerts severity counts (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: GymHealthAlertsSummaryResponseDto })
  async fetchSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: HealthAlertsSummaryQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<GymHealthAlertsSummaryResult | string> {
    if (!actor) throw new HealthAlertsUnauthenticatedException();
    const result = await this.queryService.getSummary(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'List active gym health alerts with filter/search/pagination (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: [GymHealthAlertResponseDto] })
  async fetchAlerts(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ListHealthAlertsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<GymHealthAlertsListResult | string> {
    if (!actor) throw new HealthAlertsUnauthenticatedException();
    const result = await this.queryService.listAlerts(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
