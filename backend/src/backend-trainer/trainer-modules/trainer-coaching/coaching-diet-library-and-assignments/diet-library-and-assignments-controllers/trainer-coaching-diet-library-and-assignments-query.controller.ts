// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /diet-plans and GET /assigned-members (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerDietListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-dto/trainer-coaching-diet-library-and-assignments-query.dto';
import {
  TrainerDietAssignedMemberResponseDto,
  TrainerDietPlanResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-dto/trainer-coaching-diet-library-and-assignments-response.dto';
import { TrainerDietUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-exceptions/trainer-coaching-diet-library-and-assignments.exceptions';
import {
  mapDietAssignedMembersToRag,
  mapDietPlansListToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-mappers/trainer-coaching-diet-library-and-assignments-rag.mapper';
import { TrainerDietQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-query.service';

import type {
  TrainerDietAssignedMemberWireData,
  TrainerDietPaginatedResult,
  TrainerDietPlanListWireData,
  TrainerDietSimpleResult,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning trainer diet plans and assigned member options. */
@ApiTags('Trainer — Coaching Diet Library')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_library')
export class TrainerDietQueryController {
  constructor(private readonly queryService: TrainerDietQueryService) {}

  @RagResponse<TrainerDietPlanListWireData>(mapDietPlansListToRag)
  @Get('diet-plans')
  @ApiOperation({ summary: 'List paginated trainer diet plans' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerDietPlanResponseDto] })
  async listDietPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerDietListQueryDto,
  ): Promise<TrainerDietPaginatedResult> {
    if (!actor) throw new TrainerDietUnauthenticatedException();
    return this.queryService.listDietPlans(query);
  }

  @RagResponse<TrainerDietAssignedMemberWireData[]>(mapDietAssignedMembersToRag)
  @Get('assigned-members')
  @ApiOperation({ summary: 'List trainer-assigned members with active diet plan ID' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerDietAssignedMemberResponseDto] })
  async listAssignedMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<TrainerDietSimpleResult<TrainerDietAssignedMemberWireData[]>> {
    if (!actor) throw new TrainerDietUnauthenticatedException();
    return this.queryService.listAssignedMembers(actor);
  }
}
