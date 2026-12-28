// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /earnings, /trainer_earnings/{kpis,pending,history} (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  TrainerEarningsFormatQueryDto,
  TrainerEarningsQueryDto,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-dto/trainer-earnings-overview-and-ledger-query.dto';
import {
  TrainerEarningsDataResponseDto,
  TrainerEarningsHistoryRowResponseDto,
  TrainerEarningsKpisResponseDto,
  TrainerEarningsPendingPayoutResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-dto/trainer-earnings-overview-and-ledger-response.dto';
import { TrainerEarningsUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-exceptions/trainer-earnings-overview-and-ledger.exceptions';
import {
  mapEarningsDataToRag,
  mapEarningsHistoryToRag,
  mapEarningsKpisToRag,
  mapPendingPayoutsToRag,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-mappers/trainer-earnings-overview-and-ledger-rag.mapper';
import { TrainerEarningsQueryService } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-services/trainer-earnings-overview-and-ledger-query.service';

import type {
  TrainerEarningsDataWire,
  TrainerEarningsHistoryRowWire,
  TrainerEarningsKpisWire,
  TrainerEarningsPaginatedResult,
  TrainerEarningsPendingPayoutWire,
  TrainerEarningsSimpleResult,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller preserving exact mixed FE route prefixes (/trainer/earnings & /trainer/trainer_earnings/*). */
@ApiTags('Trainer — Earnings Overview & Ledger')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer')
export class TrainerEarningsQueryController {
  constructor(private readonly queryService: TrainerEarningsQueryService) {}

  @RagResponse<TrainerEarningsDataWire>(mapEarningsDataToRag)
  @Get('earnings')
  @ApiOperation({ summary: 'Get trainer earnings KPIs, pending payouts, and paginated history' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerEarningsDataResponseDto })
  async getEarningsData(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerEarningsQueryDto,
  ): Promise<TrainerEarningsPaginatedResult<TrainerEarningsDataWire>> {
    if (!actor) throw new TrainerEarningsUnauthenticatedException();
    return this.queryService.getEarningsData(actor, query);
  }

  @RagResponse<TrainerEarningsKpisWire>(mapEarningsKpisToRag)
  @Get('trainer_earnings/kpis')
  @ApiOperation({ summary: 'Get trainer earnings KPI summary' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerEarningsKpisResponseDto })
  async getKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerEarningsFormatQueryDto,
  ): Promise<TrainerEarningsSimpleResult<TrainerEarningsKpisWire>> {
    if (!actor) throw new TrainerEarningsUnauthenticatedException();
    return this.queryService.getKpis(actor);
  }

  @RagResponse<TrainerEarningsPendingPayoutWire[]>(mapPendingPayoutsToRag)
  @Get('trainer_earnings/pending')
  @ApiOperation({ summary: 'Get trainer pending payouts list' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerEarningsPendingPayoutResponseDto] })
  async getPending(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerEarningsFormatQueryDto,
  ): Promise<TrainerEarningsSimpleResult<TrainerEarningsPendingPayoutWire[]>> {
    if (!actor) throw new TrainerEarningsUnauthenticatedException();
    return this.queryService.getPending(actor);
  }

  @RagResponse<TrainerEarningsHistoryRowWire[]>(mapEarningsHistoryToRag)
  @Get('trainer_earnings/history')
  @ApiOperation({ summary: 'Get paginated trainer earnings history ledger' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerEarningsHistoryRowResponseDto] })
  async getHistory(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerEarningsQueryDto,
  ): Promise<TrainerEarningsPaginatedResult<TrainerEarningsHistoryRowWire[]>> {
    if (!actor) throw new TrainerEarningsUnauthenticatedException();
    return this.queryService.getHistory(actor, query);
  }
}
