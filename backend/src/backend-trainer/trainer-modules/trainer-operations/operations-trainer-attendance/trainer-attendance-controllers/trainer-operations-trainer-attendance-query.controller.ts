// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /attendance, stats, today-stats, and members-basic (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  TrainerAttendanceFormatQueryDto,
  TrainerAttendanceListQueryDto,
  TrainerAttendanceStatsQueryDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-dto/trainer-operations-trainer-attendance-query.dto';
import {
  TrainerAttendanceListResponseDto,
  TrainerAttendanceMemberBasicResponseDto,
  TrainerAttendanceStatsResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-dto/trainer-operations-trainer-attendance-response.dto';
import { TrainerAttendanceUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-exceptions/trainer-operations-trainer-attendance.exceptions';
import {
  mapAttendanceListToRag,
  mapAttendanceStatsToRag,
  mapMembersBasicToRag,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-mappers/trainer-operations-trainer-attendance-rag.mapper';
import { TrainerAttendanceQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-services/trainer-operations-trainer-attendance-query.service';

import type {
  TrainerAttendanceListWire,
  TrainerAttendanceMemberBasicWire,
  TrainerAttendancePaginatedResult,
  TrainerAttendanceSimpleResult,
  TrainerAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller preserving exact mixed FE route prefixes (/trainer/attendance & /trainer/trainer_attendance/*). */
@ApiTags('Trainer — Operations Trainer Attendance')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer')
export class TrainerAttendanceQueryController {
  constructor(private readonly queryService: TrainerAttendanceQueryService) {}

  @RagResponse<TrainerAttendanceListWire>(mapAttendanceListToRag)
  @Get('attendance')
  @ApiOperation({ summary: 'List trainer personal and assigned-member attendance records' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerAttendanceListResponseDto })
  async listAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerAttendanceListQueryDto,
  ): Promise<TrainerAttendancePaginatedResult> {
    if (!actor) throw new TrainerAttendanceUnauthenticatedException();
    return this.queryService.listAttendance(actor, query);
  }

  @RagResponse<TrainerAttendanceStatsWire>(mapAttendanceStatsToRag)
  @Get('trainer_attendance/stats')
  @ApiOperation({ summary: 'Get attendance check-in summary stats for a date range' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerAttendanceStatsResponseDto })
  async getStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerAttendanceStatsQueryDto,
  ): Promise<TrainerAttendanceSimpleResult<TrainerAttendanceStatsWire>> {
    if (!actor) throw new TrainerAttendanceUnauthenticatedException();
    return this.queryService.getStats(actor, query.range);
  }

  @RagResponse<TrainerAttendanceStatsWire>(mapAttendanceStatsToRag)
  @Get('trainer_attendance/today-stats')
  @ApiOperation({ summary: 'Get today attendance check-in summary stats' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerAttendanceStatsResponseDto })
  async getTodayStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerAttendanceFormatQueryDto,
  ): Promise<TrainerAttendanceSimpleResult<TrainerAttendanceStatsWire>> {
    if (!actor) throw new TrainerAttendanceUnauthenticatedException();
    return this.queryService.getStats(actor, 'TODAY');
  }

  @RagResponse<TrainerAttendanceMemberBasicWire[]>(mapMembersBasicToRag)
  @Get('trainer_attendance/members-basic')
  @ApiOperation({ summary: 'List active PT-assigned members for attendance dropdown' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerAttendanceMemberBasicResponseDto] })
  async listMembersBasic(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerAttendanceFormatQueryDto,
  ): Promise<TrainerAttendanceSimpleResult<TrainerAttendanceMemberBasicWire[]>> {
    if (!actor) throw new TrainerAttendanceUnauthenticatedException();
    return this.queryService.listMembersBasic(actor);
  }
}
