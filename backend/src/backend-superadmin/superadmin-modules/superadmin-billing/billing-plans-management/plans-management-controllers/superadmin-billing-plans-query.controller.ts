// RESPONSIBILITY: Exposes CQRS read endpoints for SaaS subscription plans matching FE url_config.ts 1:1 (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> static routes before :id -> QueryService -> ResponseInterceptor.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminPlansListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-list-query.dto';
import { SuperadminUpgradeRequestsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-upgrade.dto';
import { SuperadminPlanUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import { mapPlansToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-mappers/superadmin-billing-plans-management-rag.mapper';
import { SuperadminBillingPlanUpgradesService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plan-upgrades.service';
import { SuperadminBillingPlansQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plans-query.service';

import type {
  PlanBusinessControlsWirePayload,
  PlanWireItem,
  UpgradeRequestWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning GET routes under /api/v1/superadmin/saas-billing/plans. */
@ApiTags('Superadmin — Billing Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/saas-billing/plans')
export class SuperadminBillingPlansQueryController {
  constructor(
    private readonly queryService: SuperadminBillingPlansQueryService,
    private readonly upgradesService: SuperadminBillingPlanUpgradesService,
  ) {}

  /** Returns filtered, sorted, paginated SaaS subscription plans (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PlanWireItem[]>(mapPlansToRag)
  @Get()
  @ApiOperation({ summary: 'List SaaS subscription plans with search, status, and sorting' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Plans loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminPlansListQueryDto,
  ): Promise<{ data: PlanWireItem[]; meta: PaginationMeta; message: string }> {
    if (!actor) throw new SuperadminPlanUnauthenticatedException();
    return this.queryService.listPlans(query);
  }

  /** Static route BEFORE :id — returns business-controls catalog/version/migration snapshot. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('business-controls')
  @ApiOperation({ summary: 'Get SaaS plans business controls snapshot' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Business controls loaded.' })
  async getBusinessControls(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<PlanBusinessControlsWirePayload> {
    if (!actor) throw new SuperadminPlanUnauthenticatedException();
    return this.queryService.getBusinessControls();
  }

  /** Static route BEFORE :id — returns tenant-initiated SaaS plan upgrade requests. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('upgrade-requests')
  @ApiOperation({ summary: 'List tenant SaaS plan upgrade requests' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Upgrade requests loaded.' })
  async listUpgradeRequests(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminUpgradeRequestsQueryDto,
  ): Promise<UpgradeRequestWireItem[]> {
    if (!actor) throw new SuperadminPlanUnauthenticatedException();
    return this.upgradesService.listUpgradeRequests(query);
  }

  /** Fetches one non-deleted SaaS plan by UUID. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get(':id')
  @ApiOperation({ summary: 'Get one SaaS subscription plan by UUID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Plan loaded.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Plan not found.' })
  async getPlanById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PlanWireItem> {
    if (!actor) throw new SuperadminPlanUnauthenticatedException();
    return this.queryService.getPlanById(id);
  }
}
