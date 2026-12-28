// RESPONSIBILITY: Thin CQRS-Lite command controller owning POST /trainer/trainer_member_attendance and /checkout/:id (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess.

import { Body, Controller, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { MemberAttendanceRecordResponseDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-dto/trainer-operations-member-attendance-response.dto';
import {
  CheckOutMemberAttendanceDto,
  CreateMemberAttendanceDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-dto/trainer-operations-member-attendance-write.dto';
import { MemberAttendanceUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-exceptions/trainer-operations-member-attendance.exceptions';
import { MemberAttendanceOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-services/trainer-operations-member-attendance-orchestrator.service';

import type {
  MemberAttendanceCommandEnvelope,
  MemberAttendanceRecordWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller on dedicated /trainer/trainer_member_attendance prefix with Rule 103 durable idempotency. */
@ApiTags('Trainer — Operations Member Attendance')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_member_attendance')
export class MemberAttendanceCommandController {
  constructor(private readonly orchestrator: MemberAttendanceOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Mark attendance for a PT-assigned member' })
  @ApiResponse({ status: HttpStatus.CREATED, type: MemberAttendanceRecordResponseDto })
  async markMemberAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateMemberAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberAttendanceCommandEnvelope<MemberAttendanceRecordWire>> {
    if (!actor) throw new MemberAttendanceUnauthenticatedException();
    const result = await this.orchestrator.markMemberAttendance(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Post('checkout/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Check out an open member attendance record by ID' })
  @ApiResponse({ status: HttpStatus.OK })
  async checkOutMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: CheckOutMemberAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberAttendanceCommandEnvelope<null>> {
    if (!actor) throw new MemberAttendanceUnauthenticatedException();
    const result = await this.orchestrator.checkOutMember(actor, id, dto ?? {}, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
