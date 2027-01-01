// RESPONSIBILITY: Thin command HTTP controller for exercise library create, update & soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ExerciseDeleteResponseDto,
  ExerciseResponseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-dto/manager-exercise-library-response.dto';
import {
  CreateExerciseDto,
  UpdateExerciseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-dto/manager-exercise-library.dto';
import { ExerciseUnauthenticatedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-exceptions/manager-exercise-library.exceptions';
import { ManagerExerciseLibraryOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-services/manager-exercise-library-orchestrator.service';

import type {
  ExerciseDeleteResultWire,
  ExerciseWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

@ApiTags('Manager — Exercise Library')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/workouts/exercises')
export class ManagerExerciseLibraryCommandController {
  constructor(private readonly orchestrator: ManagerExerciseLibraryOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create an exercise library entry' })
  @ApiResponse({ status: HttpStatus.CREATED, type: ExerciseResponseDto })
  async createExercise(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateExerciseDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ExerciseWire; requestId: string }> {
    if (!actor) throw new ExerciseUnauthenticatedException();
    const result = await this.orchestrator.createExercise(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Exercise UUID.' })
  @ApiOperation({ summary: 'Update an exercise library entry' })
  @ApiResponse({ status: HttpStatus.OK, type: ExerciseResponseDto })
  async updateExercise(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateExerciseDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ExerciseWire; requestId: string }> {
    if (!actor) throw new ExerciseUnauthenticatedException();
    const result = await this.orchestrator.updateExercise(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Exercise UUID.' })
  @ApiOperation({ summary: 'Soft-delete an exercise library entry' })
  @ApiResponse({ status: HttpStatus.OK, type: ExerciseDeleteResponseDto })
  async deleteExercise(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ExerciseDeleteResultWire; requestId: string }> {
    if (!actor) throw new ExerciseUnauthenticatedException();
    const result = await this.orchestrator.deleteExercise(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
