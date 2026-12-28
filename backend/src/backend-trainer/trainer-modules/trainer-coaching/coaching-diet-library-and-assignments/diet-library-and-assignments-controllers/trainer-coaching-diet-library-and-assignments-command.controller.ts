// RESPONSIBILITY: Thin CQRS-Lite command controller owning diet-plan writes, deletion requests, and member diet assignment (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import {
  Body,
  Controller,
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
  TrainerDietAssignedMemberResponseDto,
  TrainerDietPlanResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-dto/trainer-coaching-diet-library-and-assignments-response.dto';
import {
  AssignTrainerMemberDietDto,
  CreateTrainerDietPlanDto,
  RequestTrainerDietDeletionDto,
  UpdateTrainerDietPlanDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-dto/trainer-coaching-diet-library-and-assignments-write.dto';
import { TrainerDietUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-exceptions/trainer-coaching-diet-library-and-assignments.exceptions';
import { TrainerDietOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-orchestrator.service';

import type {
  TrainerDietAssignedMemberWireData,
  TrainerDietCommandEnvelope,
  TrainerDietPlanWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing RFC-4122 UUIDv4 Idempotency-Key on diet mutations. */
@ApiTags('Trainer — Coaching Diet Library')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_library')
export class TrainerDietCommandController {
  constructor(private readonly orchestrator: TrainerDietOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.CREATED)
  @Post('diet-plans')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Create a diet plan template' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TrainerDietPlanResponseDto })
  async createDietPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateTrainerDietPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerDietCommandEnvelope<TrainerDietPlanWireData>> {
    if (!actor) throw new TrainerDietUnauthenticatedException();
    const result = await this.orchestrator.createDietPlan(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Patch('diet-plans/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update a diet plan template' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerDietPlanResponseDto })
  async updateDietPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrainerDietPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerDietCommandEnvelope<TrainerDietPlanWireData>> {
    if (!actor) throw new TrainerDietUnauthenticatedException();
    const result = await this.orchestrator.updateDietPlan(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Post('diet-plans/:id/request-deletion')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Request manager-approved deletion of a diet plan' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerDietPlanResponseDto })
  async requestDeletion(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestTrainerDietDeletionDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerDietCommandEnvelope<TrainerDietPlanWireData>> {
    if (!actor) throw new TrainerDietUnauthenticatedException();
    const result = await this.orchestrator.requestDeletion(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Patch('assigned-members/:memberId/diet')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Assign an active diet plan to a trainer-assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerDietAssignedMemberResponseDto })
  async assignDietToMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() dto: AssignTrainerMemberDietDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerDietCommandEnvelope<TrainerDietAssignedMemberWireData>> {
    if (!actor) throw new TrainerDietUnauthenticatedException();
    const result = await this.orchestrator.assignDietToMember(actor, memberId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
