// RESPONSIBILITY: Thin read-only HTTP controller for referral KPIs, paginated list, and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerReferralsFormatQueryDto,
  ManagerReferralsListQueryDto,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-dto/manager-referrals-rewards-query.dto';
import {
  ReferralKpisResponseDto,
  ReferralResponseDto,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-dto/manager-referrals-rewards-response.dto';
import { ReferralUnauthenticatedException } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-exceptions/manager-referrals-rewards.exceptions';
import {
  mapReferralDetailToRag,
  mapReferralKpisToRag,
  mapReferralsListToRag,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-mappers/manager-referrals-rewards-rag.mapper';
import { ManagerReferralsRewardsQueryService } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-services/manager-referrals-rewards-query.service';

import type {
  ReferralKpisWire,
  ReferralListServiceResult,
  ReferralWire,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller serving `/api/v1/manager/referrals` (static `kpis` before dynamic `:id`). */
@ApiTags('Manager — Referrals & Rewards')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/referrals')
export class ManagerReferralsRewardsQueryController {
  constructor(private readonly queryService: ManagerReferralsRewardsQueryService) {}

  /** Computes authoritative branch referral KPIs (`?format=rag`). Declared before `:id`. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ReferralKpisWire>(mapReferralKpisToRag)
  @Get('kpis')
  @ApiOperation({ summary: 'Fetch referral and reward KPIs for caller branch' })
  @ApiResponse({ status: HttpStatus.OK, type: ReferralKpisResponseDto })
  async fetchReferralKPIs(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerReferralsFormatQueryDto,
  ): Promise<ReferralKpisWire> {
    if (!actor) throw new ReferralUnauthenticatedException();
    return this.queryService.fetchKpis();
  }

  /** Lists paginated branch referrals returning ReferralWire[] + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ReferralWire[]>(mapReferralsListToRag)
  @Get()
  @ApiOperation({ summary: 'List branch referrals with search, status filter, and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: [ReferralResponseDto] })
  async fetchReferrals(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerReferralsListQueryDto,
  ): Promise<ReferralListServiceResult> {
    if (!actor) throw new ReferralUnauthenticatedException();
    return this.queryService.findAllReferrals(query);
  }

  /** Fetches a single branch referral by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ReferralWire>(mapReferralDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Referral UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch referral detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: ReferralResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Referral not found.' })
  async fetchReferralById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerReferralsFormatQueryDto,
  ): Promise<ReferralWire> {
    if (!actor) throw new ReferralUnauthenticatedException();
    return this.queryService.findReferralByIdOrThrow(id);
  }
}
