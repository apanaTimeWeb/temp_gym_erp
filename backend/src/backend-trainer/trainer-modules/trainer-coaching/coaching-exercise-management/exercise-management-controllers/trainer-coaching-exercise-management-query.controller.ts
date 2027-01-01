// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /api/v1/trainer/trainer_workout/exercises (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess + PaginationMeta / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerExerciseListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-query.dto';
import { TrainerExerciseResponseDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-response.dto';
import { TrainerExerciseUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-exceptions/trainer-coaching-exercise-management.exceptions';
import { mapExercisesListToRag } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-mappers/trainer-coaching-exercise-management-rag.mapper';
import { TrainerExerciseQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-query.service';

import type {
  TrainerExerciseListWireData,
  TrainerExercisePaginatedResult,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning trainer exercise library listing. */
@ApiTags('Trainer — Coaching Exercise Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_workout')
export class TrainerExerciseQueryController {
  constructor(private readonly queryService: TrainerExerciseQueryService) {}

  @RagResponse<TrainerExerciseListWireData>(mapExercisesListToRag)
  @Get('exercises')
  @ApiOperation({ summary: 'List paginated gym exercises' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerExerciseResponseDto] })
  async listExercises(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerExerciseListQueryDto,
  ): Promise<TrainerExercisePaginatedResult> {
    if (!actor) throw new TrainerExerciseUnauthenticatedException();
    return this.queryService.listExercises(query);
  }
}
