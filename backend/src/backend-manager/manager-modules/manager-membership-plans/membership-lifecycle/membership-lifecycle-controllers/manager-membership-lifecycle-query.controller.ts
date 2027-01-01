// RESPONSIBILITY: Thin read-only HTTP controller for membership plans and overview with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerPlansFormatQueryDto,
  ManagerPlansListQueryDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-query.dto';
import {
  MembershipOverviewResponseDto,
  PlanListDataResponseDto,
  PlanResponseDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-response.dto';
import { MembershipUnauthenticatedException } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions';
import {
  mapMembershipOverviewToRag,
  mapPlanDetailToRag,
  mapPlansListToRag,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-mappers/manager-membership-lifecycle-rag.mapper';
import { ManagerMembershipLifecycleQueryService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-query.service';

import type {
  MembershipOverviewWire,
  PlanListDataWire,
  PlanListServiceResult,
  PlanWire,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static `/membership-overview` declared strictly BEFORE `/:id`). */
@ApiTags('Manager — Membership Plans & Lifecycle')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/plans')
export class ManagerMembershipLifecycleQueryController {
  constructor(private readonly queryService: ManagerMembershipLifecycleQueryService) {}

  /** Returns branch member options and renewal candidates (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<MembershipOverviewWire>(mapMembershipOverviewToRag)
  @Get('membership-overview')
  @ApiOperation({ summary: 'Fetch member options and renewal candidates overview' })
  @ApiResponse({ status: HttpStatus.OK, type: MembershipOverviewResponseDto })
  async fetchMembershipOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerPlansFormatQueryDto,
  ): Promise<MembershipOverviewWire> {
    if (!actor) throw new MembershipUnauthenticatedException();
    return this.queryService.fetchMembershipOverview();
  }

  /** Lists paginated, filtered membership plans (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PlanListDataWire>(mapPlansListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated membership plans' })
  @ApiResponse({ status: HttpStatus.OK, type: PlanListDataResponseDto })
  async fetchPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerPlansListQueryDto,
  ): Promise<PlanListServiceResult> {
    if (!actor) throw new MembershipUnauthenticatedException();
    return this.queryService.findAllPlans(query);
  }

  /** Lists pending/decided membership change requests scoped to caller gym/branch (IMP-0048). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('change-requests')
  @ApiOperation({ summary: 'List membership plan change requests' })
  async fetchChangeRequests(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query('status') status?: string,
  ) {
    if (!actor) throw new MembershipUnauthenticatedException();
    return this.queryService.fetchChangeRequests(status);
  }

  /** Fetches a single membership plan by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PlanWire>(mapPlanDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Membership plan UUID.' })
  @ApiOperation({ summary: 'Fetch membership plan details by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: PlanResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Plan not found.' })
  async fetchPlanById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerPlansFormatQueryDto,
  ): Promise<PlanWire> {
    if (!actor) throw new MembershipUnauthenticatedException();
    return this.queryService.findPlanByIdOrThrow(id);
  }
}
