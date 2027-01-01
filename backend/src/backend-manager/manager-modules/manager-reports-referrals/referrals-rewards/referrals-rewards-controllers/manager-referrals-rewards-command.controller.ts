// RESPONSIBILITY: Thin command HTTP controller for referral creation and reward claim mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Headers, HttpStatus, Param, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ReferralResponseDto } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-dto/manager-referrals-rewards-response.dto';
import { CreateReferralDto } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-dto/manager-referrals-rewards-write.dto';
import { ReferralUnauthenticatedException } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-exceptions/manager-referrals-rewards.exceptions';
import { ManagerReferralsRewardsOrchestratorService } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-services/manager-referrals-rewards-orchestrator.service';

import type { ReferralWire } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across referral logging and reward claims. */
@ApiTags('Manager — Referrals & Rewards')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/referrals')
export class ManagerReferralsRewardsCommandController {
  constructor(private readonly orchestrator: ManagerReferralsRewardsOrchestratorService) {}

  /** Logs a new branch-scoped referral in PENDING state. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a new member referral' })
  @ApiResponse({ status: HttpStatus.CREATED, type: ReferralResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate pending phone or blacklisted referrer.' })
  async createReferral(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateReferralDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ReferralWire; requestId: string }> {
    if (!actor) throw new ReferralUnauthenticatedException();
    const result = await this.orchestrator.createReferral(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Claims an eligible referral reward (JOINED + rewardStatus=PENDING, non-expired). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post(':id/claim')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Referral UUID to claim reward for.' })
  @ApiOperation({ summary: 'Claim an eligible referral reward' })
  @ApiResponse({ status: HttpStatus.OK, type: ReferralResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Not eligible, already claimed, or expired.' })
  async claimReward(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ReferralWire; requestId: string }> {
    if (!actor) throw new ReferralUnauthenticatedException();
    const result = await this.orchestrator.claimReward(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
