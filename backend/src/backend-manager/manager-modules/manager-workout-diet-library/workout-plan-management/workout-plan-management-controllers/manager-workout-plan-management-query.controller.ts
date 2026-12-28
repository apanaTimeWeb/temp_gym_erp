// RESPONSIBILITY: Thin read-only HTTP controller for workout plan list & detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: GET /api/v1/manager/workouts[/:id] -> RolesGuard -> QueryController -> QueryService -> ReadRepo -> ResponseInterceptor.
import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  WorkoutPlanListResponseDto,
  WorkoutPlanResponseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-dto/manager-workout-plan-management-response.dto';
import {
  ManagerWorkoutPlanFormatQueryDto,
  ManagerWorkoutPlanListQueryDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-dto/manager-workout-plan-management.dto';
import { WorkoutPlanUnauthenticatedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-exceptions/manager-workout-plan-management.exceptions';
import {
  mapWorkoutPlanDetailToRag,
  mapWorkoutPlansListToRag,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-mappers/manager-workout-plan-management-rag.mapper';
import { ManagerWorkoutPlanManagementQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-services/manager-workout-plan-management-query.service';

import type {
  WorkoutPlanListServiceResult,
  WorkoutWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

@ApiTags('Manager — Workout Plan Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/workouts')
export class ManagerWorkoutPlanManagementQueryController {
  constructor(private readonly queryService: ManagerWorkoutPlanManagementQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly workouts: WorkoutWire[]; readonly total: number }>(mapWorkoutPlansListToRag)
  @Get()
  @ApiOperation({ summary: 'List gym workout plans with search, level filter, and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: WorkoutPlanListResponseDto })
  async fetchWorkoutPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerWorkoutPlanListQueryDto,
  ): Promise<WorkoutPlanListServiceResult> {
    if (!actor) throw new WorkoutPlanUnauthenticatedException();
    return this.queryService.findAllWorkoutPlans(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<WorkoutWire>(mapWorkoutPlanDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Workout plan UUID.' })
  @ApiOperation({ summary: 'Fetch workout plan detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: WorkoutPlanResponseDto })
  async fetchWorkoutPlanById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerWorkoutPlanFormatQueryDto,
  ): Promise<WorkoutWire> {
    if (!actor) throw new WorkoutPlanUnauthenticatedException();
    return this.queryService.findWorkoutPlanByIdOrThrow(id);
  }
}
