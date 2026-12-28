// RESPONSIBILITY: Thin CQRS-Lite command controller owning POST /api/v1/trainer/trainer_earnings/advance-request (Rules 9, 44, 48, 83, 103, 109).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess(data: null).

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { RequestTrainerAdvanceDto } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-dto/trainer-earnings-overview-and-ledger-write.dto';
import { TrainerEarningsUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-exceptions/trainer-earnings-overview-and-ledger.exceptions';
import { TrainerEarningsOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-services/trainer-earnings-overview-and-ledger-orchestrator.service';

import type { TrainerEarningsCommandEnvelope } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller handling idempotent minor-unit salary advance requests. */
@ApiTags('Trainer — Earnings Overview & Ledger')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_earnings')
export class TrainerEarningsCommandController {
  constructor(private readonly orchestrator: TrainerEarningsOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.CREATED)
  @Post('advance-request')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Submit a PENDING salary advance request (amount in minor units)' })
  @ApiResponse({ status: HttpStatus.CREATED })
  async requestAdvance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: RequestTrainerAdvanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerEarningsCommandEnvelope<null>> {
    if (!actor) throw new TrainerEarningsUnauthenticatedException();
    const result = await this.orchestrator.requestAdvance(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
