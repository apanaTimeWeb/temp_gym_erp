// RESPONSIBILITY: Thin CQRS-Lite command controller owning session create, update, cancel, attendance/no-show, and booking-request actions (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  TrainerSessionNullEnvelopeDto,
  TrainerSessionResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-dto/trainer-coaching-sessions-response.dto';
import {
  CreateTrainerSessionDto,
  MarkTrainerSessionAttendanceDto,
  UpdateTrainerSessionDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-dto/trainer-coaching-sessions-write.dto';
import { TrainerSessionUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';
import { TrainerSessionOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-orchestrator.service';

import type {
  TrainerSessionCommandEnvelope,
  TrainerSessionWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing RFC-4122 UUIDv4 Idempotency-Key on session mutations. */
@ApiTags('Trainer — Coaching Sessions')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer')
export class TrainerSessionCommandController {
  constructor(private readonly orchestrator: TrainerSessionOrchestratorService) {}

  @Idempotent() @HttpCode(HttpStatus.CREATED) @Post('sessions')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Schedule a coaching session' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TrainerSessionResponseDto })
  async createSession(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateTrainerSessionDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerSessionCommandEnvelope<TrainerSessionWireData>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    const result = await this.orchestrator.createSession(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent() @HttpCode(HttpStatus.OK) @Post('trainer_sessions/booking-requests/:id/accept')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Accept a client booking request' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerSessionNullEnvelopeDto })
  async acceptBookingRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerSessionCommandEnvelope<null>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    const result = await this.orchestrator.respondBookingRequest(actor, id, 'accept', key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent() @HttpCode(HttpStatus.OK) @Post('trainer_sessions/booking-requests/:id/decline')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Decline a client booking request' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerSessionNullEnvelopeDto })
  async declineBookingRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerSessionCommandEnvelope<null>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    const result = await this.orchestrator.respondBookingRequest(actor, id, 'decline', key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent() @HttpCode(HttpStatus.OK) @Post('trainer_sessions/:id/attendance')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Mark session attendance or no-show' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerSessionNullEnvelopeDto })
  async markAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MarkTrainerSessionAttendanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerSessionCommandEnvelope<null>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    const result = await this.orchestrator.markAttendanceOrNoShow(actor, id, dto ?? {}, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent() @HttpCode(HttpStatus.OK) @Patch('trainer_sessions/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Update a scheduled coaching session' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerSessionResponseDto })
  async updateSession(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrainerSessionDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerSessionCommandEnvelope<TrainerSessionWireData>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    const result = await this.orchestrator.updateSession(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent() @HttpCode(HttpStatus.OK) @Delete('trainer_sessions/:id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Soft-cancel a coaching session' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerSessionNullEnvelopeDto })
  async cancelSession(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerSessionCommandEnvelope<null>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    const result = await this.orchestrator.cancelSession(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
