// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /members, /:memberId/entries, and /:memberId/summary (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ProgressEntriesQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-dto/trainer-coaching-individual-progress-query.dto';
import {
  ProgressEntryResponseDto,
  ProgressMemberBasicResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-dto/trainer-coaching-individual-progress-response.dto';
import { TrainerProgressUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';
import {
  mapProgressEntriesToRag,
  mapProgressMembersToRag,
  mapProgressSummaryToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-mappers/trainer-coaching-individual-progress-rag.mapper';
import { TrainerProgressQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-query.service';

import type {
  ProgressEntriesListWireData,
  ProgressMemberBasicWireData,
  ProgressPaginatedResult,
  ProgressSimpleResult,
  ProgressSummaryWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning trainer individual progress queries (static /members before :memberId). */
@ApiTags('Trainer — Coaching Individual Progress')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_progress_tracking')
export class TrainerProgressQueryController {
  constructor(private readonly queryService: TrainerProgressQueryService) {}

  @RagResponse<ProgressMemberBasicWireData[]>(mapProgressMembersToRag)
  @Get('members')
  @ApiOperation({ summary: 'List trainer-assigned members for progress tracking' })
  @ApiResponse({ status: HttpStatus.OK, type: [ProgressMemberBasicResponseDto] })
  async listMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ProgressSimpleResult<ProgressMemberBasicWireData[]>> {
    if (!actor) throw new TrainerProgressUnauthenticatedException();
    return this.queryService.listMembers(actor);
  }

  @RagResponse<ProgressEntriesListWireData>(mapProgressEntriesToRag)
  @Get(':memberId/entries')
  @ApiOperation({ summary: 'List paginated progress entries for an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: [ProgressEntryResponseDto] })
  async listEntries(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Query() query: ProgressEntriesQueryDto,
  ): Promise<ProgressPaginatedResult> {
    if (!actor) throw new TrainerProgressUnauthenticatedException();
    return this.queryService.listEntries(actor, memberId, query);
  }

  @RagResponse<ProgressSummaryWireData>(mapProgressSummaryToRag)
  @Get(':memberId/summary')
  @ApiOperation({ summary: 'Get progress summary deltas for an assigned member' })
  @ApiResponse({ status: HttpStatus.OK })
  async getSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<ProgressSimpleResult<ProgressSummaryWireData>> {
    if (!actor) throw new TrainerProgressUnauthenticatedException();
    return this.queryService.getSummary(actor, memberId);
  }
}
