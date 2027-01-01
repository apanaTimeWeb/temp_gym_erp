// RESPONSIBILITY: Thin CQRS-Lite command controller owning POST/PATCH/DELETE /workouts and POST /workouts/:id/assign (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  TrainerWorkoutAssignResultResponseDto,
  TrainerWorkoutPlanDeleteEnvelopeDto,
  TrainerWorkoutPlanResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-dto/trainer-coaching-workout-plans-response.dto';
import {
  AssignTrainerWorkoutPlanDto,
  CreateTrainerWorkoutPlanDto,
  UpdateTrainerWorkoutPlanDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-dto/trainer-coaching-workout-plans-write.dto';
import { TrainerWorkoutPlanUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';
import { TrainerWorkoutPlanOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-orchestrator.service';

import type {
  TrainerWorkoutAssignResultWireData,
  TrainerWorkoutPlanCommandEnvelope,
  TrainerWorkoutPlanWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing RFC-4122 UUIDv4 Idempotency-Key on workout plan mutations. */
@ApiTags('Trainer — Coaching Workout Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_workout')
export class TrainerWorkoutPlanCommandController {
  constructor(private readonly orchestrator: TrainerWorkoutPlanOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.CREATED)
  @Post('workouts')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Create a workout plan template' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TrainerWorkoutPlanResponseDto })
  async createPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateTrainerWorkoutPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerWorkoutPlanCommandEnvelope<TrainerWorkoutPlanWireData>> {
    if (!actor) throw new TrainerWorkoutPlanUnauthenticatedException();
    const result = await this.orchestrator.createPlan(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Post('workouts/:id/assign')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Batch-assign a workout plan to trainer-assigned members' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerWorkoutAssignResultResponseDto })
  async assignPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignTrainerWorkoutPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerWorkoutPlanCommandEnvelope<TrainerWorkoutAssignResultWireData>> {
    if (!actor) throw new TrainerWorkoutPlanUnauthenticatedException();
    const result = await this.orchestrator.assignPlan(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Patch('workouts/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update a workout plan template' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerWorkoutPlanResponseDto })
  async updatePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrainerWorkoutPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerWorkoutPlanCommandEnvelope<TrainerWorkoutPlanWireData>> {
    if (!actor) throw new TrainerWorkoutPlanUnauthenticatedException();
    const result = await this.orchestrator.updatePlan(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Delete('workouts/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Soft-delete a workout plan template' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerWorkoutPlanDeleteEnvelopeDto })
  async deletePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerWorkoutPlanCommandEnvelope<null>> {
    if (!actor) throw new TrainerWorkoutPlanUnauthenticatedException();
    const result = await this.orchestrator.deletePlan(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
