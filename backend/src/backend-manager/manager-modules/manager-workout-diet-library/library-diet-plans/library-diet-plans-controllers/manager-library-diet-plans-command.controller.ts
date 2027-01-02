// RESPONSIBILITY: Thin command HTTP controller for diet plan create, update & guarded soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: POST/PATCH/DELETE /api/v1/manager/library/diet-plans[/:id] -> RolesGuard -> Idempotency -> CommandController -> OrchestratorService -> WriteRepo.
import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  DietPlanDeleteResponseDto,
  DietPlanResponseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-dto/manager-library-diet-plans-response.dto';
import {
  CreateDietPlanDto,
  UpdateDietPlanDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-dto/manager-library-diet-plans.dto';
import { DietPlanUnauthenticatedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-exceptions/manager-library-diet-plans.exceptions';
import { ManagerLibraryDietPlansOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-services/manager-library-diet-plans-orchestrator.service';

import type {
  DietPlanDeleteResultWire,
  DietPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

@ApiTags('Manager — Library Diet Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/library/diet-plans')
export class ManagerLibraryDietPlansCommandController {
  constructor(private readonly orchestrator: ManagerLibraryDietPlansOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a diet plan template' })
  @ApiResponse({ status: HttpStatus.CREATED, type: DietPlanResponseDto })
  async createDietPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateDietPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: DietPlanWire; requestId: string }> {
    if (!actor) throw new DietPlanUnauthenticatedException();
    const result = await this.orchestrator.createDietPlan(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Diet plan UUID.' })
  @ApiOperation({ summary: 'Update a diet plan template (also supports rejecting deletion requests)' })
  @ApiResponse({ status: HttpStatus.OK, type: DietPlanResponseDto })
  async updateDietPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateDietPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: DietPlanWire; requestId: string }> {
    if (!actor) throw new DietPlanUnauthenticatedException();
    const result = await this.orchestrator.updateDietPlan(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post(':id/unassign')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Diet plan UUID.' })
  @ApiOperation({ summary: 'Soft-unassign all active member assignments for a diet plan prior to deletion' })
  async unassignDietPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { dietPlanId: string; unassignedCount: number }; requestId: string }> {
    if (!actor) throw new DietPlanUnauthenticatedException();
    const result = await this.orchestrator.unassignDietPlan(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Diet plan UUID.' })
  @ApiOperation({ summary: 'Soft-delete a diet plan template (blocked with 409 if actively assigned)' })
  @ApiResponse({ status: HttpStatus.OK, type: DietPlanDeleteResponseDto })
  async deleteDietPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: DietPlanDeleteResultWire; requestId: string }> {
    if (!actor) throw new DietPlanUnauthenticatedException();
    const result = await this.orchestrator.deleteDietPlan(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
