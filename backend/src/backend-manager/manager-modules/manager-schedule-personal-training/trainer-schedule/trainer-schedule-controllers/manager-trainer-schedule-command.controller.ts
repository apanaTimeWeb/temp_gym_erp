// RESPONSIBILITY: Thin command HTTP controller for trainer shift create, update & soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ShiftDeleteResponseDto,
  TrainerShiftResponseDto,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-dto/manager-trainer-schedule-response.dto';
import {
  CreateTrainerShiftDto,
  UpdateTrainerShiftDto,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-dto/manager-trainer-schedule.dto';
import { ShiftUnauthenticatedException } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-exceptions/manager-trainer-schedule.exceptions';
import { ManagerTrainerScheduleOrchestratorService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-services/manager-trainer-schedule-orchestrator.service';

import type {
  ShiftDeleteResultWire,
  TrainerShiftWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 3 shift mutations. */
@ApiTags('Manager — Trainer Schedule')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/schedule/shifts')
export class ManagerTrainerScheduleCommandController {
  constructor(private readonly orchestrator: ManagerTrainerScheduleOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a trainer shift with overlap protection' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TrainerShiftResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Overlapping active shift.' })
  async createShift(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateTrainerShiftDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: TrainerShiftWire; requestId: string }> {
    if (!actor) throw new ShiftUnauthenticatedException();
    const result = await this.orchestrator.createShift(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Trainer shift UUID.' })
  @ApiOperation({ summary: 'Update a trainer shift with overlap protection' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerShiftResponseDto })
  async updateShift(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateTrainerShiftDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: TrainerShiftWire; requestId: string }> {
    if (!actor) throw new ShiftUnauthenticatedException();
    const result = await this.orchestrator.updateShift(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Trainer shift UUID.' })
  @ApiOperation({ summary: 'Soft-delete a trainer shift' })
  @ApiResponse({ status: HttpStatus.OK, type: ShiftDeleteResponseDto })
  async deleteShift(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ShiftDeleteResultWire; requestId: string }> {
    if (!actor) throw new ShiftUnauthenticatedException();
    const result = await this.orchestrator.deleteShift(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
