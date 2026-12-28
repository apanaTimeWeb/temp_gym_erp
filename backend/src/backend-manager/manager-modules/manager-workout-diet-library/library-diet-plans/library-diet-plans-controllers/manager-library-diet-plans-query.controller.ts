// RESPONSIBILITY: Thin read-only HTTP controller for diet plan list & detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: GET /api/v1/manager/library/diet-plans[/:id] -> RolesGuard -> QueryController -> QueryService -> ReadRepo -> ResponseInterceptor.
import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  DietPlanListResponseDto,
  DietPlanResponseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-dto/manager-library-diet-plans-response.dto';
import {
  ManagerDietPlanFormatQueryDto,
  ManagerDietPlanListQueryDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-dto/manager-library-diet-plans.dto';
import { DietPlanUnauthenticatedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-exceptions/manager-library-diet-plans.exceptions';
import {
  mapDietPlanDetailToRag,
  mapDietPlansListToRag,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-mappers/manager-library-diet-plans-rag.mapper';
import { ManagerLibraryDietPlansQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-services/manager-library-diet-plans-query.service';

import type {
  DietPlanListServiceResult,
  DietPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

@ApiTags('Manager — Library Diet Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/library/diet-plans')
export class ManagerLibraryDietPlansQueryController {
  constructor(private readonly queryService: ManagerLibraryDietPlansQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly dietPlans: DietPlanWire[]; readonly total: number }>(mapDietPlansListToRag)
  @Get()
  @ApiOperation({ summary: 'List gym diet plans with search, goal/deletionRequested filters & pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: DietPlanListResponseDto })
  async fetchDietPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerDietPlanListQueryDto,
  ): Promise<DietPlanListServiceResult> {
    if (!actor) throw new DietPlanUnauthenticatedException();
    return this.queryService.findAllDietPlans(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<DietPlanWire>(mapDietPlanDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Diet plan UUID.' })
  @ApiOperation({ summary: 'Fetch diet plan detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: DietPlanResponseDto })
  async fetchDietPlanById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerDietPlanFormatQueryDto,
  ): Promise<DietPlanWire> {
    if (!actor) throw new DietPlanUnauthenticatedException();
    return this.queryService.findDietPlanByIdOrThrow(id);
  }
}
