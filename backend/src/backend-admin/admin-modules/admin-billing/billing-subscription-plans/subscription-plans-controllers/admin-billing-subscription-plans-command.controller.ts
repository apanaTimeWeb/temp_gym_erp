// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/subscriptions/upgradePlan enforcing Rule 103 UUIDv4 Idempotency-Key.
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> 200 OK ApiSuccess(data: null).

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { UpgradeSubscriptionPlanDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-dto/admin-billing-subscription-plans-write.dto';
import { SubPlansUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-exceptions/admin-billing-subscription-plans.exceptions';
import { AdminBillingSubscriptionPlansOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-services/admin-billing-subscription-plans-orchestrator.service';

import type { SaasPlanUpgradeResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /api/v1/admin/subscriptions/upgradePlan`. */
@ApiTags('Admin — Subscription Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/subscriptions')
export class AdminBillingSubscriptionPlansCommandController {
  constructor(private readonly orchestrator: AdminBillingSubscriptionPlansOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('upgradePlan')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Submit a SaaS plan upgrade request for caller gym' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Upgrade request created (data: null)' })
  async upgradePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpgradeSubscriptionPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SaasPlanUpgradeResult> {
    if (!actor) throw new SubPlansUnauthenticatedException();
    const result = await this.orchestrator.requestUpgrade(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
