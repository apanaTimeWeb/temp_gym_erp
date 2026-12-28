// RESPONSIBILITY: Thin CQRS-Lite command controller owning POST /attendance and POST /trainer_attendance/checkout/:staffId (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess.

import { Body, Controller, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerAttendanceRecordResponseDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-dto/trainer-operations-trainer-attendance-response.dto';
import {
  CheckOutTrainerAttendanceDto,
  CreateTrainerAttendanceDto,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-dto/trainer-operations-trainer-attendance-write.dto';
import { TrainerAttendanceUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-exceptions/trainer-operations-trainer-attendance.exceptions';
import { TrainerAttendanceOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-services/trainer-operations-trainer-attendance-orchestrator.service';

import type {
  TrainerAttendanceCommandEnvelope,
  TrainerAttendanceRecordWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller matching FE trainer attendance POST routes with Rule 103 durable idempotency. */
@ApiTags('Trainer — Operations Trainer Attendance')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer')
export class TrainerAttendanceCommandController {
  constructor(private readonly orchestrator: TrainerAttendanceOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.CREATED)
  @Post('attendance')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Record trainer self check-in or create manual attendance entry' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TrainerAttendanceRecordResponseDto })
  async createAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateTrainerAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerAttendanceCommandEnvelope<TrainerAttendanceRecordWire | null>> {
    if (!actor) throw new TrainerAttendanceUnauthenticatedException();
    const result = await this.orchestrator.createAttendance(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Post('trainer_attendance/checkout/:staffId')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Check out authenticated trainer open attendance record' })
  @ApiResponse({ status: HttpStatus.OK })
  async checkOutSelf(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('staffId', new ParseUUIDPipe({ version: '4' })) staffId: string,
    @Body() dto: CheckOutTrainerAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerAttendanceCommandEnvelope<null>> {
    if (!actor) throw new TrainerAttendanceUnauthenticatedException();
    const result = await this.orchestrator.checkOutSelf(actor, staffId, dto ?? {}, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
