// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/usage (Gate 7 HttpStatus enum, Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { UsageAnalyticsResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-dto/admin-billing-usage-analytics-response.dto';
import { UsageAnalyticsQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-dto/admin-billing-usage-analytics.dto';
import { UsageUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-exceptions/admin-billing-usage-analytics.exceptions';
import { formatUsageAnalyticsAsRag } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-mappers/admin-billing-usage-analytics-rag.mapper';
import { AdminBillingUsageAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-services/admin-billing-usage-analytics-query.service';

import type { UsageAnalyticsResult } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/usage`. */
@ApiTags('Admin — Billing Usage Analytics')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/usage')
export class AdminBillingUsageAnalyticsQueryController {
  constructor(private readonly queryService: AdminBillingUsageAnalyticsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<UsageAnalyticsResult | string>((payload) =>
    typeof payload === 'string' ? payload : formatUsageAnalyticsAsRag(payload.data),
  )
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch metered SaaS usage analytics and live resource counts (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: UsageAnalyticsResponseDto })
  async fetchMyUsage(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: UsageAnalyticsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UsageAnalyticsResult | string> {
    if (!actor) throw new UsageUnauthenticatedException();
    const result = await this.queryService.getMyUsage(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
