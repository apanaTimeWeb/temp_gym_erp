// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/subscriptions/toggleAutoRenew enforcing Rule 103 UUIDv4 Idempotency-Key.
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> 200 OK ApiSuccess(data: null).

import { Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SubOverviewUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-exceptions/admin-billing-subscriptions-overview.exceptions';
import { AdminBillingSubscriptionsOverviewOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-services/admin-billing-subscriptions-overview-orchestrator.service';

import type { ToggleAutoRenewResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /api/v1/admin/subscriptions/toggleAutoRenew`. */
@ApiTags('Admin — Subscriptions Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/subscriptions')
export class AdminBillingSubscriptionsOverviewCommandController {
  constructor(private readonly orchestrator: AdminBillingSubscriptionsOverviewOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('toggleAutoRenew')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Toggle auto-renewal on caller gym active SaaS subscription' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Auto-renewal toggled (data: null)' })
  async toggleAutoRenew(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ToggleAutoRenewResult> {
    if (!actor) throw new SubOverviewUnauthenticatedException();
    const result = await this.orchestrator.toggleAutoRenew(actor, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
