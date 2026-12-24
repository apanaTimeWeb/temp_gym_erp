// RESPONSIBILITY: Thin read-only HTTP controller for all 6 attendance-dashboard GET routes with PII-masked RAG projections (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AttendanceFormatQueryDto,
  AttendanceWindowQueryDto,
  MemberAttendanceListQueryDto,
  StaffAttendanceListQueryDto,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-dto/admin-attendance-dashboard-query.dto';
import {
  AttendanceBranchRefResponseDto,
  AttendanceSummaryResponseDto,
  AttendanceTrendPointResponseDto,
  MemberAttendanceResponseDto,
  StaffOptionResponseDto,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-dto/admin-attendance-dashboard-response.dto';
import { AttendanceUnauthenticatedException } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-exceptions/admin-attendance-dashboard.exceptions';
import {
  mapAttendanceBranchesToRag,
  mapAttendanceSummaryToRag,
  mapAttendanceTrendToRag,
  mapMemberAttendanceToRag,
  mapStaffAttendanceToRag,
  mapStaffOptionsToRag,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-mappers/admin-attendance-dashboard-rag.mapper';
import { AdminAttendanceDashboardQueryService } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-services/admin-attendance-dashboard-query.service';

import type {
  AttendanceBranchRefWire,
  AttendanceSummaryWire,
  AttendanceTrendPointWire,
  MemberAttendanceWire,
  PaginatedResponse,
  StaffAttendanceListData,
  StaffOptionWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning 6 static GET routes under `/api/v1/admin/attendance`. */
@ApiTags('Admin — Attendance Dashboard')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/attendance')
export class AdminAttendanceDashboardQueryController {
  constructor(private readonly queryService: AdminAttendanceDashboardQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<MemberAttendanceWire[]>(mapMemberAttendanceToRag)
  @Get('records')
  @ApiOperation({ summary: 'List paginated member attendance records with masked phones' })
  @ApiResponse({ status: HttpStatus.OK, type: [MemberAttendanceResponseDto] })
  async fetchRecords(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: MemberAttendanceListQueryDto): Promise<PaginatedResponse<MemberAttendanceWire[]>> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.fetchRecords(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AttendanceSummaryWire>(mapAttendanceSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Fetch member attendance KPIs sourced strictly from attendance_records' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceSummaryResponseDto })
  async fetchSummary(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: AttendanceWindowQueryDto): Promise<AttendanceSummaryWire> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.fetchSummary(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AttendanceTrendPointWire[]>(mapAttendanceTrendToRag)
  @Get('trend')
  @ApiOperation({ summary: 'Fetch daily member attendance trend series' })
  @ApiResponse({ status: HttpStatus.OK, type: [AttendanceTrendPointResponseDto] })
  async fetchTrend(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: AttendanceWindowQueryDto): Promise<AttendanceTrendPointWire[]> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.fetchTrend(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ items: AttendanceBranchRefWire[] }>(mapAttendanceBranchesToRag)
  @Get('branch-references')
  @ApiOperation({ summary: 'List active gym branches for attendance filters' })
  @ApiResponse({ status: HttpStatus.OK, type: [AttendanceBranchRefResponseDto] })
  async fetchBranchReferences(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() _query: AttendanceFormatQueryDto): Promise<{ items: AttendanceBranchRefWire[] }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.fetchBranchReferences();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<StaffAttendanceListData>(mapStaffAttendanceToRag)
  @Get('staff-records')
  @ApiOperation({ summary: 'List paginated staff attendance records with summary counts' })
  async fetchStaffRecords(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() query: StaffAttendanceListQueryDto): Promise<PaginatedResponse<StaffAttendanceListData>> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.fetchStaffRecords(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<StaffOptionWire[]>(mapStaffOptionsToRag)
  @Get('staff-options')
  @ApiOperation({ summary: 'List active staff roster options for manual punch modal' })
  @ApiResponse({ status: HttpStatus.OK, type: [StaffOptionResponseDto] })
  async fetchStaffOptions(@CurrentUser() actor: AuthenticatedActor | undefined, @Query() _query: AttendanceFormatQueryDto): Promise<StaffOptionWire[]> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    return this.queryService.fetchStaffOptions();
  }
}
