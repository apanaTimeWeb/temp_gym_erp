// RESPONSIBILITY: Thin read-only controller for GET fetchSubscription and GET fetchKPIs (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SubscriptionOverviewQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-dto/admin-billing-subscriptions-overview-query.dto';
import {
  CurrentSubscriptionResponseDto,
  SubscriptionKpisResponseDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-dto/admin-billing-subscriptions-overview-response.dto';
import { SubOverviewUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-exceptions/admin-billing-subscriptions-overview.exceptions';
import { AdminBillingSubscriptionsOverviewQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-services/admin-billing-subscriptions-overview-query.service';

import type {
  CurrentSubscriptionResult,
  SubscriptionKpisResult,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET fetchSubscription` and `GET fetchKPIs`. */
@ApiTags('Admin — Subscriptions Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/subscriptions')
export class AdminBillingSubscriptionsOverviewQueryController {
  constructor(private readonly queryService: AdminBillingSubscriptionsOverviewQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('fetchSubscription')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch active SaaS subscription details for caller gym (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: CurrentSubscriptionResponseDto })
  async fetchSubscription(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SubscriptionOverviewQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CurrentSubscriptionResult | string> {
    if (!actor) throw new SubOverviewUnauthenticatedException();
    const result = await this.queryService.getCurrentSubscription(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('fetchKPIs')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch SaaS subscription KPIs for caller gym (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: SubscriptionKpisResponseDto })
  async fetchKPIs(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SubscriptionOverviewQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SubscriptionKpisResult | string> {
    if (!actor) throw new SubOverviewUnauthenticatedException();
    const result = await this.queryService.getKpis(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
