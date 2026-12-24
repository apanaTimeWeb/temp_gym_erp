// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/usage/upgrade-request enforcing Rule 103 UUIDv4 Idempotency-Key.
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> 201 Created ApiSuccess.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { UsageUpgradeRequestResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-dto/admin-billing-usage-analytics-response.dto';
import { RequestUsageUpgradeDto } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-dto/admin-billing-usage-analytics.dto';
import { UsageUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-exceptions/admin-billing-usage-analytics.exceptions';
import { AdminBillingUsageAnalyticsOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-services/admin-billing-usage-analytics-orchestrator.service';

import type { UsageUpgradeRequestResult } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /api/v1/admin/usage/upgrade-request`. */
@ApiTags('Admin — Billing Usage Analytics')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/usage')
export class AdminBillingUsageAnalyticsCommandController {
  constructor(private readonly orchestrator: AdminBillingUsageAnalyticsOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post('upgrade-request')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Submit a plan upgrade request from usage analytics' })
  @ApiResponse({ status: HttpStatus.CREATED, type: UsageUpgradeRequestResponseDto })
  async requestUpgrade(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: RequestUsageUpgradeDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UsageUpgradeRequestResult> {
    if (!actor) throw new UsageUnauthenticatedException();
    const result = await this.orchestrator.requestUpgrade(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
