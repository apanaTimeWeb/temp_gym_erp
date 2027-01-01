// RESPONSIBILITY: Thin command HTTP controller for workout plan create, update & guarded soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: POST/PATCH/DELETE /api/v1/manager/workouts[/:id] -> RolesGuard -> Idempotency -> CommandController -> OrchestratorService -> WriteRepo.
import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  WorkoutPlanDeleteResponseDto,
  WorkoutPlanResponseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-dto/manager-workout-plan-management-response.dto';
import {
  CreateWorkoutPlanDto,
  UpdateWorkoutPlanDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-dto/manager-workout-plan-management.dto';
import { WorkoutPlanUnauthenticatedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-exceptions/manager-workout-plan-management.exceptions';
import { ManagerWorkoutPlanManagementOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-services/manager-workout-plan-management-orchestrator.service';

import type {
  WorkoutDeleteResultWire,
  WorkoutWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

@ApiTags('Manager — Workout Plan Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/workouts')
export class ManagerWorkoutPlanManagementCommandController {
  constructor(private readonly orchestrator: ManagerWorkoutPlanManagementOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a workout plan template' })
  @ApiResponse({ status: HttpStatus.CREATED, type: WorkoutPlanResponseDto })
  async createWorkoutPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateWorkoutPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: WorkoutWire; requestId: string }> {
    if (!actor) throw new WorkoutPlanUnauthenticatedException();
    const result = await this.orchestrator.createWorkoutPlan(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Workout plan UUID.' })
  @ApiOperation({ summary: 'Update a workout plan template' })
  @ApiResponse({ status: HttpStatus.OK, type: WorkoutPlanResponseDto })
  async updateWorkoutPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateWorkoutPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: WorkoutWire; requestId: string }> {
    if (!actor) throw new WorkoutPlanUnauthenticatedException();
    const result = await this.orchestrator.updateWorkoutPlan(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Workout plan UUID.' })
  @ApiOperation({ summary: 'Soft-delete a workout plan template (blocked with 409 if actively assigned)' })
  @ApiResponse({ status: HttpStatus.OK, type: WorkoutPlanDeleteResponseDto })
  async deleteWorkoutPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: WorkoutDeleteResultWire; requestId: string }> {
    if (!actor) throw new WorkoutPlanUnauthenticatedException();
    const result = await this.orchestrator.deleteWorkoutPlan(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
