// RESPONSIBILITY: Thin CQRS-Lite command controller owning PATCH/DELETE /api/v1/trainer/trainer_members/:memberId/notes/:noteId (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerNotesMemberEnvelopeDto } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-dto/trainer-members-trainer-notes-response.dto';
import { UpdateTrainerNoteDto } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-dto/trainer-members-trainer-notes-write.dto';
import { TrainerNotesUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-exceptions/trainer-members-trainer-notes.exceptions';
import { TrainerNotesOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-orchestrator.service';

import type {
  TrainerNotesCommandEnvelope,
  TrainerNotesMemberWireData,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning trainer note edits and soft-deletes (member detail & note create stay registered on directory controller). */
@ApiTags('Trainer — Members Trainer Notes')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_members')
export class TrainerNotesCommandController {
  constructor(private readonly orchestrator: TrainerNotesOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Patch(':memberId/notes/:noteId')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update a trainer-authored note on an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerNotesMemberEnvelopeDto })
  async updateNote(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Param('noteId', ParseUUIDPipe) noteId: string,
    @Body() dto: UpdateTrainerNoteDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerNotesCommandEnvelope<TrainerNotesMemberWireData>> {
    if (!actor) throw new TrainerNotesUnauthenticatedException();
    const result = await this.orchestrator.updateNote(actor, memberId, noteId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Delete(':memberId/notes/:noteId')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Soft-delete a trainer-authored note on an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerNotesMemberEnvelopeDto })
  async deleteNote(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Param('noteId', ParseUUIDPipe) noteId: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerNotesCommandEnvelope<TrainerNotesMemberWireData>> {
    if (!actor) throw new TrainerNotesUnauthenticatedException();
    const result = await this.orchestrator.deleteNote(actor, memberId, noteId, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
