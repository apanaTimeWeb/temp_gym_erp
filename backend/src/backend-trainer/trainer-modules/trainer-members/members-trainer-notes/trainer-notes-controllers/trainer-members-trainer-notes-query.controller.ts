// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /api/v1/trainer/trainer_members/notes-members (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerNotesFormatQueryDto } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-dto/trainer-members-trainer-notes-query.dto';
import { TrainerNotesSelectorEnvelopeDto } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-dto/trainer-members-trainer-notes-response.dto';
import { TrainerNotesUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-exceptions/trainer-members-trainer-notes.exceptions';
import { mapNotesSelectorToRag } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-mappers/trainer-members-trainer-notes-rag.mapper';
import { TrainerNotesQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-query.service';

import type { TrainerNotesSelectorWireData } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller mounted BEFORE MembersDirectoryAndProfileModule so static notes-members matches ahead of :id. */
@ApiTags('Trainer — Members Trainer Notes')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_members')
export class TrainerNotesQueryController {
  constructor(private readonly queryService: TrainerNotesQueryService) {}

  @RagResponse<TrainerNotesSelectorWireData>(mapNotesSelectorToRag)
  @Get('notes-members')
  @ApiOperation({ summary: 'List assigned members for trainer notes selector dropdown' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerNotesSelectorEnvelopeDto })
  async listMemberOptions(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerNotesFormatQueryDto,
  ): Promise<TrainerNotesSelectorWireData> {
    if (!actor) throw new TrainerNotesUnauthenticatedException();
    return this.queryService.listMemberOptions(actor.userId);
  }
}
