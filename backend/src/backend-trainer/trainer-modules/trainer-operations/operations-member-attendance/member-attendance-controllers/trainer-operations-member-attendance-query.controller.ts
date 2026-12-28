// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /trainer/trainer_member_attendance/* (non-colliding with Unit 13; Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  MemberAttendanceFormatQueryDto,
  MemberAttendanceListQueryDto,
  MemberAttendanceStatsQueryDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-dto/trainer-operations-member-attendance-query.dto';
import {
  MemberAttendanceBasicResponseDto,
  MemberAttendanceListResponseDto,
  MemberAttendanceStatsResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-dto/trainer-operations-member-attendance-response.dto';
import { MemberAttendanceUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-exceptions/trainer-operations-member-attendance.exceptions';
import {
  mapMemberAttendanceBasicsToRag,
  mapMemberAttendanceListToRag,
  mapMemberAttendanceStatsToRag,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-mappers/trainer-operations-member-attendance-rag.mapper';
import { MemberAttendanceQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-services/trainer-operations-member-attendance-query.service';

import type {
  MemberAttendanceBasicWire,
  MemberAttendanceListWire,
  MemberAttendancePaginatedResult,
  MemberAttendanceSimpleResult,
  MemberAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller on dedicated /trainer/trainer_member_attendance prefix (avoids collision with Unit 13). */
@ApiTags('Trainer — Operations Member Attendance')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_member_attendance')
export class MemberAttendanceQueryController {
  constructor(private readonly queryService: MemberAttendanceQueryService) {}

  @RagResponse<MemberAttendanceListWire>(mapMemberAttendanceListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated PT-assigned member attendance records' })
  @ApiResponse({ status: HttpStatus.OK, type: MemberAttendanceListResponseDto })
  async listMemberAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: MemberAttendanceListQueryDto,
  ): Promise<MemberAttendancePaginatedResult> {
    if (!actor) throw new MemberAttendanceUnauthenticatedException();
    return this.queryService.listMemberAttendance(actor, query);
  }

  @RagResponse<MemberAttendanceStatsWire>(mapMemberAttendanceStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Get member attendance stats (?date= or ?range=, default TODAY)' })
  @ApiResponse({ status: HttpStatus.OK, type: MemberAttendanceStatsResponseDto })
  async getStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: MemberAttendanceStatsQueryDto,
  ): Promise<MemberAttendanceSimpleResult<MemberAttendanceStatsWire>> {
    if (!actor) throw new MemberAttendanceUnauthenticatedException();
    return this.queryService.getStats(actor, query.date ?? query.range);
  }

  @RagResponse<MemberAttendanceStatsWire>(mapMemberAttendanceStatsToRag)
  @Get('today-stats')
  @ApiOperation({ summary: 'Get today member attendance stats' })
  @ApiResponse({ status: HttpStatus.OK, type: MemberAttendanceStatsResponseDto })
  async getTodayStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: MemberAttendanceFormatQueryDto,
  ): Promise<MemberAttendanceSimpleResult<MemberAttendanceStatsWire>> {
    if (!actor) throw new MemberAttendanceUnauthenticatedException();
    return this.queryService.getStats(actor, 'TODAY');
  }

  @RagResponse<MemberAttendanceBasicWire[]>(mapMemberAttendanceBasicsToRag)
  @Get('members-basic')
  @ApiOperation({ summary: 'List active PT-assigned members for mark-attendance dropdown' })
  @ApiResponse({ status: HttpStatus.OK, type: [MemberAttendanceBasicResponseDto] })
  async listMembersBasic(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: MemberAttendanceFormatQueryDto,
  ): Promise<MemberAttendanceSimpleResult<MemberAttendanceBasicWire[]>> {
    if (!actor) throw new MemberAttendanceUnauthenticatedException();
    return this.queryService.listMembersBasic(actor);
  }
}
