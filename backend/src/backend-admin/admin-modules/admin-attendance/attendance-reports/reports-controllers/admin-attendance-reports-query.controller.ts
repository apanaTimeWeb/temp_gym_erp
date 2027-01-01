// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/reports/attendance and /branch-references (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AttendanceReportBranchRefsQueryDto,
  AttendanceReportQueryDto,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-dto/admin-attendance-reports-query.dto';
import {
  AttendanceReportBranchRefItemDto,
  AttendanceReportResponseDto,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-dto/admin-attendance-reports-response.dto';
import { AttendanceReportsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-exceptions/admin-attendance-reports.exceptions';
import { AdminAttendanceReportsQueryService } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-services/admin-attendance-reports-query.service';

import type {
  AttendanceReportBranchRefsResult,
  AttendanceReportResult,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-types/admin-attendance-reports.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Read-only query controller owning strictly `GET /api/v1/admin/reports/attendance` and `/branch-references`. */
@ApiTags('Admin — Attendance Reports')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/reports/attendance')
export class AdminAttendanceReportsQueryController {
  constructor(private readonly queryService: AdminAttendanceReportsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('branch-references')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch minimal active branch references for attendance reports (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: [AttendanceReportBranchRefItemDto] })
  async fetchBranchReferences(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AttendanceReportBranchRefsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AttendanceReportBranchRefsResult | string> {
    if (!actor) throw new AttendanceReportsUnauthenticatedException();
    const result = await this.queryService.getBranchReferences(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch branch attendance summary & 7-day heatmap report (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceReportResponseDto })
  async fetchAttendanceReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AttendanceReportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AttendanceReportResult | string> {
    if (!actor) throw new AttendanceReportsUnauthenticatedException();
    const result = await this.queryService.getAttendanceReport(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
