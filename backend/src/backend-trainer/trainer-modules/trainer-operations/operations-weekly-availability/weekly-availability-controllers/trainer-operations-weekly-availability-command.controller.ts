// RESPONSIBILITY: Thin CQRS-Lite command controller owning PATCH /api/v1/trainer/trainer_schedule/availability (Rules 9, 10, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> ParseArrayPipe -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess.

import { Body, Controller, Headers, HttpCode, HttpStatus, ParseArrayPipe, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { WeeklyAvailabilitySlotResponseDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-dto/trainer-operations-weekly-availability-response.dto';
import { WeeklyAvailabilitySlotDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-dto/trainer-operations-weekly-availability-write.dto';
import { TrainerAvailabilityUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';
import { TrainerAvailabilityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-orchestrator.service';

import type {
  AvailabilityCommandEnvelope,
  WeeklyAvailabilitySlotWireData,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller validating raw 7-element JSON array matching FE contract 1:1. */
@ApiTags('Trainer — Operations Weekly Availability')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_schedule')
export class TrainerAvailabilityCommandController {
  constructor(private readonly orchestrator: TrainerAvailabilityOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Patch('availability')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Replace trainer 7-day recurring availability schedule' })
  @ApiResponse({ status: HttpStatus.OK, type: [WeeklyAvailabilitySlotResponseDto] })
  async updateAvailability(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body(new ParseArrayPipe({ items: WeeklyAvailabilitySlotDto, whitelist: true, forbidNonWhitelisted: true }))
    dtoList: WeeklyAvailabilitySlotDto[],
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AvailabilityCommandEnvelope<WeeklyAvailabilitySlotWireData[]>> {
    if (!actor) throw new TrainerAvailabilityUnauthenticatedException();
    const result = await this.orchestrator.updateAvailability(actor, dtoList, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
