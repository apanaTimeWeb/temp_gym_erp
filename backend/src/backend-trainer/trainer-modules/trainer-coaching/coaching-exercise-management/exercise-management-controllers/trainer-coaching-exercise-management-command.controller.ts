// RESPONSIBILITY: Thin CQRS-Lite command controller owning POST/PATCH/DELETE /api/v1/trainer/trainer_workout/exercises (Rules 9, 44, 48, 83, 103).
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
  TrainerExerciseDeleteEnvelopeDto,
  TrainerExerciseResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-response.dto';
import {
  CreateTrainerExerciseDto,
  UpdateTrainerExerciseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-write.dto';
import { TrainerExerciseUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-exceptions/trainer-coaching-exercise-management.exceptions';
import { TrainerExerciseOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-orchestrator.service';

import type {
  TrainerExerciseCommandEnvelope,
  TrainerExerciseWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing RFC-4122 UUIDv4 Idempotency-Key on exercise CRUD mutations. */
@ApiTags('Trainer — Coaching Exercise Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_workout')
export class TrainerExerciseCommandController {
  constructor(private readonly orchestrator: TrainerExerciseOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.CREATED)
  @Post('exercises')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Create a gym exercise' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TrainerExerciseResponseDto })
  async createExercise(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateTrainerExerciseDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerExerciseCommandEnvelope<TrainerExerciseWireData>> {
    if (!actor) throw new TrainerExerciseUnauthenticatedException();
    const result = await this.orchestrator.createExercise(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Patch('exercises/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update a gym exercise' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerExerciseResponseDto })
  async updateExercise(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrainerExerciseDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerExerciseCommandEnvelope<TrainerExerciseWireData>> {
    if (!actor) throw new TrainerExerciseUnauthenticatedException();
    const result = await this.orchestrator.updateExercise(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Delete('exercises/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Soft-delete a gym exercise' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerExerciseDeleteEnvelopeDto })
  async deleteExercise(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerExerciseCommandEnvelope<null>> {
    if (!actor) throw new TrainerExerciseUnauthenticatedException();
    const result = await this.orchestrator.deleteExercise(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
