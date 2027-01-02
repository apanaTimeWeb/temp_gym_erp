// RESPONSIBILITY: Thin command HTTP controller for idempotent attendance mark & checkout mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: POST /api/v1/manager/attendance[/checkout/:id] -> RolesGuard -> Idempotency -> CommandController -> OrchestratorService.
import { Body, Controller, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AttendanceSingleResponseDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-response.dto';
import {
  MarkAttendanceDto,
  UpdateAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-write.dto';
import { AttendanceUnauthenticatedException } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-exceptions/manager-attendance-tracking.exceptions';
import { ManagerAttendanceTrackingOrchestratorService } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-services/manager-attendance-tracking-orchestrator.service';

import type { AttendanceWire } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

@ApiTags('Manager — Attendance Tracking')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/attendance')
export class ManagerAttendanceTrackingCommandController {
  constructor(private readonly orchestrator: ManagerAttendanceTrackingOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Mark member or staff attendance for a civil date (409 on duplicate)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: AttendanceSingleResponseDto })
  async markAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: MarkAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AttendanceWire; requestId: string }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    const result = await this.orchestrator.markAttendance(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Attendance record UUID.' })
  @ApiOperation({ summary: 'Correct an existing member or staff attendance record' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceSingleResponseDto })
  async updateAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AttendanceWire; requestId: string }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    const result = await this.orchestrator.updateAttendance(actor, id, dto ?? {}, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('checkout/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Attendance record UUID.' })
  @ApiOperation({ summary: 'Check out an active attendance record' })
  @ApiResponse({ status: HttpStatus.OK, type: AttendanceSingleResponseDto })
  async checkOutAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AttendanceWire; requestId: string }> {
    if (!actor) throw new AttendanceUnauthenticatedException();
    const result = await this.orchestrator.checkOutAttendance(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
