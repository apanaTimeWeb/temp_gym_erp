// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/gym-health-alerts/:id/dismiss enforcing Rule 103 UUIDv4 Idempotency-Key.
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> 200 OK ApiSuccess(data: null).

import { Controller, Headers, HttpCode, HttpStatus, Param, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { HealthAlertsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-exceptions/admin-gyms-health-alerts-monitoring.exceptions';
import { AdminGymsHealthAlertsMonitoringOrchestratorService } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-services/admin-gyms-health-alerts-monitoring-orchestrator.service';

import type { GymHealthAlertDismissResult } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /api/v1/admin/gym-health-alerts/:id/dismiss`. */
@ApiTags('Admin — Gym Health Alerts Monitoring')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/gym-health-alerts')
export class AdminGymsHealthAlertsMonitoringCommandController {
  constructor(private readonly orchestrator: AdminGymsHealthAlertsMonitoringOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/dismiss')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Dismiss (resolve) a gym health alert atomically' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Alert dismissed (data: null)' })
  async dismissAlert(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<GymHealthAlertDismissResult> {
    if (!actor) throw new HealthAlertsUnauthenticatedException();
    const result = await this.orchestrator.dismissAlert(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
