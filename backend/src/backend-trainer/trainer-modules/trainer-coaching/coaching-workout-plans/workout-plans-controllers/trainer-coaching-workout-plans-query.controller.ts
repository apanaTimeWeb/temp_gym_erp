// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /workouts and GET /assigned-members (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerWorkoutPlanListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-dto/trainer-coaching-workout-plans-query.dto';
import {
  TrainerWorkoutAssignedMemberResponseDto,
  TrainerWorkoutPlanResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-dto/trainer-coaching-workout-plans-response.dto';
import { TrainerWorkoutPlanUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';
import {
  mapAssignedMembersToRag,
  mapWorkoutPlansListToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-mappers/trainer-coaching-workout-plans-rag.mapper';
import { TrainerWorkoutPlanQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-query.service';

import type {
  TrainerWorkoutAssignedMemberWireData,
  TrainerWorkoutPlanListWireData,
  TrainerWorkoutPlanPaginatedResult,
  TrainerWorkoutPlanSimpleResult,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning trainer workout plans listing and assigned members options. */
@ApiTags('Trainer — Coaching Workout Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_workout')
export class TrainerWorkoutPlanQueryController {
  constructor(private readonly queryService: TrainerWorkoutPlanQueryService) {}

  @RagResponse<TrainerWorkoutPlanListWireData>(mapWorkoutPlansListToRag)
  @Get('workouts')
  @ApiOperation({ summary: 'List paginated trainer workout plans' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerWorkoutPlanResponseDto] })
  async listPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerWorkoutPlanListQueryDto,
  ): Promise<TrainerWorkoutPlanPaginatedResult> {
    if (!actor) throw new TrainerWorkoutPlanUnauthenticatedException();
    return this.queryService.listPlans(query);
  }

  @RagResponse<TrainerWorkoutAssignedMemberWireData[]>(mapAssignedMembersToRag)
  @Get('assigned-members')
  @ApiOperation({ summary: 'List members assigned to authenticated trainer for plan assignment' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerWorkoutAssignedMemberResponseDto] })
  async listAssignedMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<TrainerWorkoutPlanSimpleResult<TrainerWorkoutAssignedMemberWireData[]>> {
    if (!actor) throw new TrainerWorkoutPlanUnauthenticatedException();
    return this.queryService.listAssignedMembers(actor);
  }
}
