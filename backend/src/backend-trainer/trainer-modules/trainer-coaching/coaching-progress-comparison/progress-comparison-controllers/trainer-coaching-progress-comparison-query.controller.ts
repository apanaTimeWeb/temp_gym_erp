// RESPONSIBILITY: Thin read-only query controller owning GET /api/v1/trainer/trainer_progress_comparison/{members,snapshots} (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ComparisonSnapshotsQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-dto/trainer-coaching-progress-comparison-query.dto';
import {
  ComparisonMemberResponseDto,
  ComparisonSnapshotResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-dto/trainer-coaching-progress-comparison-response.dto';
import { TrainerComparisonUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-exceptions/trainer-coaching-progress-comparison.exceptions';
import {
  mapComparisonMembersToRag,
  mapComparisonSnapshotsToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-mappers/trainer-coaching-progress-comparison-rag.mapper';
import { TrainerComparisonQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-services/trainer-coaching-progress-comparison-query.service';

import type {
  ComparisonMemberSnapshotWireData,
  ComparisonMemberWireData,
  ComparisonSimpleResult,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller avoiding route collisions with Unit 10 /trainer/trainer_progress_tracking/*. */
@ApiTags('Trainer — Coaching Progress Comparison')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_progress_comparison')
export class TrainerComparisonQueryController {
  constructor(private readonly queryService: TrainerComparisonQueryService) {}

  @RagResponse<ComparisonMemberWireData[]>(mapComparisonMembersToRag)
  @Get('members')
  @ApiOperation({ summary: 'List trainer-assigned members eligible for comparison' })
  @ApiResponse({ status: HttpStatus.OK, type: [ComparisonMemberResponseDto] })
  async listMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ComparisonSimpleResult<ComparisonMemberWireData[]>> {
    if (!actor) throw new TrainerComparisonUnauthenticatedException();
    return this.queryService.listMembers(actor);
  }

  @RagResponse<ComparisonMemberSnapshotWireData[]>(mapComparisonSnapshotsToRag)
  @Get('snapshots')
  @ApiOperation({ summary: 'Compute side-by-side progress comparison snapshots for up to 10 assigned members' })
  @ApiResponse({ status: HttpStatus.OK, type: [ComparisonSnapshotResponseDto] })
  async getSnapshots(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ComparisonSnapshotsQueryDto,
  ): Promise<ComparisonSimpleResult<ComparisonMemberSnapshotWireData[]>> {
    if (!actor) throw new TrainerComparisonUnauthenticatedException();
    return this.queryService.getSnapshots(actor, query.memberIds);
  }
}
