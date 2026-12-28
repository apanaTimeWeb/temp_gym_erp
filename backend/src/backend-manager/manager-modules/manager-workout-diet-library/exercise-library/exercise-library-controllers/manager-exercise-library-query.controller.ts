// RESPONSIBILITY: Thin read-only HTTP controller for exercise library list & detail with RAG projections (Rules 9, 12, 48, 83, 117).
import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ExerciseListResponseDto,
  ExerciseResponseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-dto/manager-exercise-library-response.dto';
import {
  ManagerExerciseFormatQueryDto,
  ManagerExerciseListQueryDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-dto/manager-exercise-library.dto';
import { ExerciseUnauthenticatedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-exceptions/manager-exercise-library.exceptions';
import {
  mapExerciseDetailToRag,
  mapExercisesListToRag,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-mappers/manager-exercise-library-rag.mapper';
import { ManagerExerciseLibraryQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-services/manager-exercise-library-query.service';

import type {
  ExerciseListServiceResult,
  ExerciseWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

@ApiTags('Manager — Exercise Library')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/workouts/exercises')
export class ManagerExerciseLibraryQueryController {
  constructor(private readonly queryService: ManagerExerciseLibraryQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly exercises: ExerciseWire[]; readonly total: number }>(mapExercisesListToRag)
  @Get()
  @ApiOperation({ summary: 'List gym exercise library with search, level filter, and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: ExerciseListResponseDto })
  async fetchExercises(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerExerciseListQueryDto,
  ): Promise<ExerciseListServiceResult> {
    if (!actor) throw new ExerciseUnauthenticatedException();
    return this.queryService.findAllExercises(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ExerciseWire>(mapExerciseDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Exercise UUID.' })
  @ApiOperation({ summary: 'Fetch exercise detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: ExerciseResponseDto })
  async fetchExerciseById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerExerciseFormatQueryDto,
  ): Promise<ExerciseWire> {
    if (!actor) throw new ExerciseUnauthenticatedException();
    return this.queryService.findExerciseByIdOrThrow(id);
  }
}
