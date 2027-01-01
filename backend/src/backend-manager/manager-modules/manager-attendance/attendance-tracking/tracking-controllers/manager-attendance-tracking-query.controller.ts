// RESPONSIBILITY: Thin read-only HTTP controller for attendance list, stats, history & subject lookups with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: GET /api/v1/manager/attendance[/stats|/history|/members|/staff] -> RolesGuard -> QueryController -> QueryService -> ResponseInterceptor.
import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerAttendanceHistoryQueryDto,
  ManagerAttendanceListQueryDto,
  ManagerAttendanceLookupQueryDto,
  ManagerAttendanceStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-query.dto';
import {
  AttendanceHistoryResponseDto,
  AttendanceListResponseDto,
  AttendanceMembersResponseDto,
  AttendanceStaffResponseDto,
  AttendanceStatsResponseDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-response.dto';
import { AttendanceUnauthenticatedException } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-exceptions/manager-attendance-tracking.exceptions';
import {
  mapAttendanceHistoryToRag,
  mapAttendanceListToRag,
  mapAttendanceStatsToRag,
  mapMemberSnapshotsToRag,
  mapStaffSnapshotsToRag,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-mappers/manager-attendance-tracking-rag.mapper';
import { ManagerAttendanceTrackingQueryService } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-services/manager-attendance-tracking-query.service';

import type {
  AttendanceListServiceResult,
  AttendanceStatsWire,
  AttendanceWire,
  MemberSnapshotWire,
  StaffSnapshotWire,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

@ApiTags('Manager — Attendance Tracking')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/attendance')
export class ManagerAttendanceTrackingQueryController {
  constructor(private readonly queryService: ManagerAttendanceTrackingQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly attendances: AttendanceWire[]; readonly total: number }>(mapAttendanceListToRag)
  @Get()
  @ApiOperation({ summary: 'List member & staff attendance records with tenant-TZ filters and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceListResponseDto })
  async fetchRecords(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: ManagerAttendanceListQueryDto): Promise<AttendanceListServiceResult> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.findAllRecords(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AttendanceStatsWire>(mapAttendanceStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch check-in KPI counts for a tenant-TZ date range' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceStatsResponseDto })
  async fetchStats(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: ManagerAttendanceStatsQueryDto): Promise<AttendanceStatsWire> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.getStats(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AttendanceWire[]>(mapAttendanceHistoryToRag)
  @Get('history')
  @ApiOperation({ summary: 'Fetch attendance calendar history for one member or staff member' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceHistoryResponseDto })
  async fetchHistory(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: ManagerAttendanceHistoryQueryDto): Promise<AttendanceWire[]> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.findHistory(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly members: MemberSnapshotWire[] }>(mapMemberSnapshotsToRag)
  @Get('members')
  @ApiOperation({ summary: 'Lookup gym members (phone masked) for attendance marking & QR scanner' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceMembersResponseDto })
  async fetchMembers(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: ManagerAttendanceLookupQueryDto): Promise<{ members: MemberSnapshotWire[] }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.findMembers(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly staff: StaffSnapshotWire[] }>(mapStaffSnapshotsToRag)
  @Get('staff')
  @ApiOperation({ summary: 'Lookup non-terminated gym staff (phone masked) for attendance marking' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceStaffResponseDto })
  async fetchStaff(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: ManagerAttendanceLookupQueryDto): Promise<{ staff: StaffSnapshotWire[] }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.findStaff(query);
  }
}
