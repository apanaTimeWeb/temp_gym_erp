// RESPONSIBILITY: Thin read-only HTTP controller for trainer schedule overview and shift detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ScheduleOverviewResponseDto,
  TrainerShiftResponseDto,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-dto/manager-trainer-schedule-response.dto';
import {
  ManagerShiftFormatQueryDto,
  ManagerTrainerScheduleQueryDto,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-dto/manager-trainer-schedule.dto';
import { ShiftUnauthenticatedException } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-exceptions/manager-trainer-schedule.exceptions';
import {
  mapScheduleOverviewToRag,
  mapTrainerShiftDetailToRag,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-mappers/manager-trainer-schedule-rag.mapper';
import { ManagerTrainerScheduleQueryService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-services/manager-trainer-schedule-query.service';

import type {
  ScheduleOverviewWire,
  TrainerShiftWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller serving `/api/v1/manager/schedule`. */
@ApiTags('Manager — Trainer Schedule')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/schedule')
export class ManagerTrainerScheduleQueryController {
  constructor(private readonly queryService: ManagerTrainerScheduleQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ScheduleOverviewWire>(mapScheduleOverviewToRag)
  @Get()
  @ApiOperation({ summary: 'Fetch branch trainer schedules and weekly KPIs' })
  @ApiResponse({ status: HttpStatus.OK, type: ScheduleOverviewResponseDto })
  async fetchSchedule(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerTrainerScheduleQueryDto,
  ): Promise<ScheduleOverviewWire> {
    if (!actor) throw new ShiftUnauthenticatedException();
    return this.queryService.fetchSchedule(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<TrainerShiftWire>(mapTrainerShiftDetailToRag)
  @Get('shifts/:id')
  @ApiParam({ name: 'id', description: 'Trainer shift UUID.' })
  @ApiOperation({ summary: 'Fetch trainer shift detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerShiftResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Shift not found.' })
  async fetchShiftById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerShiftFormatQueryDto,
  ): Promise<TrainerShiftWire> {
    if (!actor) throw new ShiftUnauthenticatedException();
    return this.queryService.findShiftByIdOrThrow(id);
  }
}
