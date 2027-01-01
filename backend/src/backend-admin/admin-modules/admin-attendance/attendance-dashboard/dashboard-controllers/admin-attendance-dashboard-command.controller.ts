// RESPONSIBILITY: Thin command controller for manual staff attendance create & adjust with UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess<StaffAttendanceWire>.

import { Body, Controller, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { StaffAttendanceResponseDto } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-dto/admin-attendance-dashboard-response.dto';
import { UpsertStaffAttendanceDto } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-dto/admin-attendance-dashboard-write.dto';
import { AttendanceUnauthenticatedException } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-exceptions/admin-attendance-dashboard.exceptions';
import { AdminAttendanceDashboardOrchestratorService } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-services/admin-attendance-dashboard-orchestrator.service';

import type { StaffAttendanceWire } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning `POST /staff-records` and `PATCH /staff-records/:id`. */
@ApiTags('Admin — Attendance Dashboard')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/attendance')
export class AdminAttendanceDashboardCommandController {
  constructor(private readonly orchestrator: AdminAttendanceDashboardOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('staff-records')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a manual staff attendance punch' })
  @ApiResponse({ status: HttpStatus.CREATED, type: StaffAttendanceResponseDto })
  async createStaffRecord(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpsertStaffAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StaffAttendanceWire; requestId: string }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    const result = await this.orchestrator.createStaffRecord(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('staff-records/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Staff attendance record UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Adjust an existing staff attendance punch' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffAttendanceResponseDto })
  async updateStaffRecord(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpsertStaffAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StaffAttendanceWire; requestId: string }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    const result = await this.orchestrator.updateStaffRecord(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
