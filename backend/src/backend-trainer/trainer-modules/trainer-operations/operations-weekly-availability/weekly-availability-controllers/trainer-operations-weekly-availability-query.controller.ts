// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /api/v1/trainer/schedule (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerScheduleResponseDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-dto/trainer-operations-weekly-availability-response.dto';
import { TrainerAvailabilityUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';
import { mapScheduleToRag } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-mappers/trainer-operations-weekly-availability-rag.mapper';
import { TrainerAvailabilityQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-services/trainer-operations-weekly-availability-query.service';

import type {
  AvailabilitySimpleResult,
  TrainerScheduleWireData,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning trainer schedule & recurring availability read. */
@ApiTags('Trainer — Operations Weekly Availability')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer')
export class TrainerAvailabilityQueryController {
  constructor(private readonly queryService: TrainerAvailabilityQueryService) {}

  @RagResponse<TrainerScheduleWireData>(mapScheduleToRag)
  @Get('schedule')
  @ApiOperation({ summary: 'Fetch trainer 7-day weekly availability and active leave summary' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerScheduleResponseDto })
  async getSchedule(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<AvailabilitySimpleResult<TrainerScheduleWireData>> {
    if (!actor) throw new TrainerAvailabilityUnauthenticatedException();
    return this.queryService.getSchedule(actor);
  }
}
