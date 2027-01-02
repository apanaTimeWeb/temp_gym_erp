// RESPONSIBILITY: Thin read-only HTTP controller for membership plan queries with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminPlansDetailQueryDto,
  AdminPlansListQueryDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-dto/admin-billing-plans-catalog-query.dto';
import { PlanResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-dto/admin-billing-plans-catalog-response.dto';
import { PlansUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-exceptions/admin-billing-plans-catalog.exceptions';
import {
  mapPlanDetailToRag,
  mapPlansListToRag,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-mappers/admin-billing-plans-catalog-rag.mapper';
import { AdminBillingPlansCatalogChangeRequestsService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-change-requests.service';
import { AdminBillingPlansCatalogQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-query.service';

import type { AdminChangeRequestWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-change-requests.service';
import type {
  PlansListResult,
  PlanWire,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static `fetchAllPlans` declared before `:id`). */
@ApiTags('Admin — Billing Plans Catalog')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/plans')
export class AdminBillingPlansCatalogQueryController {
  constructor(
    private readonly queryService: AdminBillingPlansCatalogQueryService,
    private readonly changeRequestsService: AdminBillingPlansCatalogChangeRequestsService,
  ) {}

  /** Lists membership change requests across all gym branches (`PENDING|APPROVED|REJECTED`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('change-requests')
  @ApiOperation({ summary: 'List gym membership change requests awaiting admin decision' })
  async listChangeRequests(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query('status') status?: string,
  ): Promise<AdminChangeRequestWire[]> {
    if (!actor) throw new PlansUnauthenticatedException();
    return this.changeRequestsService.listChangeRequests(status);
  }

  /** Lists paginated membership plans with server-side filters (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PlanWire[]>(mapPlansListToRag)
  @Get('fetchAllPlans')
  @ApiOperation({ summary: 'List paginated gym membership plans (Rule 109 minor units + currency)' })
  @ApiResponse({ status: HttpStatus.OK, type: [PlanResponseDto] })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async fetchAllPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminPlansListQueryDto,
  ): Promise<PlansListResult> {
    if (!actor) throw new PlansUnauthenticatedException();
    return this.queryService.fetchAllPlans(query);
  }

  /** Fetches one membership plan detail by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PlanWire>(mapPlanDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Membership plan UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Fetch one gym membership plan by UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: PlanResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Plan not found.' })
  async fetchPlanById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: AdminPlansDetailQueryDto,
  ): Promise<PlanWire> {
    if (!actor) throw new PlansUnauthenticatedException();
    return this.queryService.fetchPlanById(id);
  }
}
