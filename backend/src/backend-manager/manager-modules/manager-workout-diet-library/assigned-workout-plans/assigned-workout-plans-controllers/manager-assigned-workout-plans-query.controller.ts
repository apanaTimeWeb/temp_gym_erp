// RESPONSIBILITY: Thin read-only HTTP controller for assigned workout plans list with RAG projection (Rules 9, 12, 48, 83, 117).
// FLOW: GET /api/v1/manager/workout/assignments -> RolesGuard -> QueryController -> QueryService -> ReadRepo -> ResponseInterceptor.
import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AssignedWorkoutPlansListResponseDto } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-dto/manager-assigned-workout-plans-response.dto';
import { ManagerAssignedWorkoutPlansListQueryDto } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-dto/manager-assigned-workout-plans.dto';
import { AssignedWorkoutPlansUnauthenticatedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-exceptions/manager-assigned-workout-plans.exceptions';
import { mapAssignedWorkoutPlansToRag } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-mappers/manager-assigned-workout-plans-rag.mapper';
import { ManagerAssignedWorkoutPlansQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-services/manager-assigned-workout-plans-query.service';

import type {
  AssignedWorkoutPlanListServiceResult,
  AssignedWorkoutPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-types/manager-assigned-workout-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

@ApiTags('Manager — Assigned Workout Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/workout/assignments')
export class ManagerAssignedWorkoutPlansQueryController {
  constructor(private readonly queryService: ManagerAssignedWorkoutPlansQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AssignedWorkoutPlanWire[]>(mapAssignedWorkoutPlansToRag)
  @Get()
  @ApiOperation({ summary: 'List workout plans assigned to members (read-only)' })
  @ApiResponse({ status: HttpStatus.OK, type: AssignedWorkoutPlansListResponseDto })
  async fetchAssignments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerAssignedWorkoutPlansListQueryDto,
  ): Promise<AssignedWorkoutPlanListServiceResult> {
    if (!actor) throw new AssignedWorkoutPlansUnauthenticatedException();
    return this.queryService.findAllAssignments(query);
  }
}
