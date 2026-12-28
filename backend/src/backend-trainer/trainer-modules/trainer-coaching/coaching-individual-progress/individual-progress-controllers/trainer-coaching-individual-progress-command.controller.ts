// RESPONSIBILITY: Thin CQRS-Lite command controller owning POST/PATCH/DELETE /:memberId/entries (Rules 9, 44, 48, 83, 103).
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
  ProgressDeleteEnvelopeDto,
  ProgressEntryResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-dto/trainer-coaching-individual-progress-response.dto';
import {
  CreateProgressEntryDto,
  UpdateProgressEntryDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-dto/trainer-coaching-individual-progress-write.dto';
import { TrainerProgressUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';
import { TrainerProgressOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-orchestrator.service';

import type {
  ProgressCommandEnvelope,
  ProgressEntryWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing RFC-4122 UUIDv4 Idempotency-Key on progress entry mutations. */
@ApiTags('Trainer — Coaching Individual Progress')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_progress_tracking')
export class TrainerProgressCommandController {
  constructor(private readonly orchestrator: TrainerProgressOrchestratorService) {}

  @Idempotent() @HttpCode(HttpStatus.CREATED) @Post(':memberId/entries')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Create a progress entry for an assigned member' })
  @ApiResponse({ status: HttpStatus.CREATED, type: ProgressEntryResponseDto })
  async createEntry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() dto: CreateProgressEntryDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ProgressCommandEnvelope<ProgressEntryWireData>> {
    if (!actor) throw new TrainerProgressUnauthenticatedException();
    const result = await this.orchestrator.createEntry(actor, memberId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent() @HttpCode(HttpStatus.OK) @Patch(':memberId/entries/:entryId')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Update a progress entry for an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: ProgressEntryResponseDto })
  async updateEntry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateProgressEntryDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ProgressCommandEnvelope<ProgressEntryWireData>> {
    if (!actor) throw new TrainerProgressUnauthenticatedException();
    const result = await this.orchestrator.updateEntry(actor, memberId, entryId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent() @HttpCode(HttpStatus.OK) @Delete(':memberId/entries/:entryId')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Soft-delete a progress entry for an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: ProgressDeleteEnvelopeDto })
  async deleteEntry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ProgressCommandEnvelope<null>> {
    if (!actor) throw new TrainerProgressUnauthenticatedException();
    const result = await this.orchestrator.deleteEntry(actor, memberId, entryId, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
