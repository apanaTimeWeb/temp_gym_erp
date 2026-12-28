// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /api/v1/trainer/trainer_schedule/leaves (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerLeavesListQueryDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-dto/trainer-operations-leave-requests-query.dto';
import { TrainerLeaveRequestResponseDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-dto/trainer-operations-leave-requests-response.dto';
import { TrainerLeaveUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-exceptions/trainer-operations-leave-requests.exceptions';
import { mapLeaveRequestsToRag } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-mappers/trainer-operations-leave-requests-rag.mapper';
import { TrainerLeaveQueryService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-services/trainer-operations-leave-requests-query.service';

import type {
  TrainerLeaveRequestWire,
  TrainerLeavesPaginatedResult,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller for trainer leave requests (non-colliding with Unit 12 /schedule & /availability). */
@ApiTags('Trainer — Operations Leave Requests')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_schedule/leaves')
export class TrainerLeaveQueryController {
  constructor(private readonly queryService: TrainerLeaveQueryService) {}

  @RagResponse<TrainerLeaveRequestWire[]>(mapLeaveRequestsToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated non-cancelled trainer leave requests' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerLeaveRequestResponseDto] })
  async listLeaves(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerLeavesListQueryDto,
  ): Promise<TrainerLeavesPaginatedResult> {
    if (!actor) throw new TrainerLeaveUnauthenticatedException();
    return this.queryService.listLeaves(actor, query);
  }
}
