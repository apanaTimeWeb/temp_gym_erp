// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/subscriptions/fetchPlans (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ListSubscriptionPlansQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-dto/admin-billing-subscription-plans-query.dto';
import { SaasPlanResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-dto/admin-billing-subscription-plans-response.dto';
import { SubPlansUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-exceptions/admin-billing-subscription-plans.exceptions';
import { AdminBillingSubscriptionPlansQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-services/admin-billing-subscription-plans-query.service';

import type { SaasPlansListResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/subscriptions/fetchPlans`. */
@ApiTags('Admin — Subscription Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/subscriptions')
export class AdminBillingSubscriptionPlansQueryController {
  constructor(private readonly queryService: AdminBillingSubscriptionPlansQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('fetchPlans')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'List active public SaaS subscription plans (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: [SaasPlanResponseDto] })
  async fetchPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ListSubscriptionPlansQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SaasPlansListResult | string> {
    if (!actor) throw new SubPlansUnauthenticatedException();
    const result = await this.queryService.listPlans(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
