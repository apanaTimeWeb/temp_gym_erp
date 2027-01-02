// RESPONSIBILITY: Exposes CQRS idempotent write endpoints for SaaS plans CRUD, archive, and guarded delete (Rules 12, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> Idempotency-Key -> Orchestrator -> ApiSuccess + X-Cache header.

import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminPlanCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-create.dto';
import { SuperadminPlanUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-update.dto';
import {
  SuperadminUpgradeApproveDto,
  SuperadminUpgradeRejectDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-upgrade.dto';
import { SuperadminPlanUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import { SuperadminBillingPlanUpgradesService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plan-upgrades.service';
import { SuperadminBillingPlansOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plans-orchestrator.service';

import type {
  PlanWireItem,
  UpgradeRequestDecisionResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

function requireActorId(actor: AuthenticatedActor | undefined): string {
  if (!actor) throw new SuperadminPlanUnauthenticatedException();
  return actor.userId;
}

/** Command controller owning POST/PATCH/DELETE routes under /api/v1/superadmin/saas-billing/plans. */
@ApiTags('Superadmin — Billing Plans')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/saas-billing/plans')
export class SuperadminBillingPlansCommandController {
  constructor(
    private readonly orchestrator: SuperadminBillingPlansOrchestratorService,
    private readonly upgradesService: SuperadminBillingPlanUpgradesService,
  ) {}

  /** Approves a pending SaaS plan upgrade request atomically (updates subscription + gym + issues invoice). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('upgrade-requests/:id/approve')
  @ApiOperation({ summary: 'Approve a pending SaaS plan upgrade request' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async approveUpgradeRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminUpgradeApproveDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: UpgradeRequestDecisionResult; requestId: string }> {
    const actorId = requireActorId(actor);
    const result = await this.upgradesService.approveUpgradeRequest(
      actorId,
      actor!.role,
      id,
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Rejects a pending SaaS plan upgrade request with a mandatory reason note. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('upgrade-requests/:id/reject')
  @ApiOperation({ summary: 'Reject a pending SaaS plan upgrade request' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async rejectUpgradeRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminUpgradeRejectDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: UpgradeRequestDecisionResult; requestId: string }> {
    const actorId = requireActorId(actor);
    const result = await this.upgradesService.rejectUpgradeRequest(
      actorId,
      actor!.role,
      id,
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Creates a new SaaS subscription plan idempotently (201 Created). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiOperation({ summary: 'Create a SaaS subscription plan' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Plan created.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate name or key mismatch.' })
  async createPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminPlanCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanWireItem; requestId: string }> {
    const result = await this.orchestrator.createPlan(requireActorId(actor), dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates a SaaS plan and bumps version_number idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a SaaS subscription plan' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async updatePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminPlanUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanWireItem; requestId: string }> {
    const result = await this.orchestrator.updatePlan(
      requireActorId(actor),
      id,
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Archives a SaaS plan idempotently without removing existing tenant subscriptions. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id/archive')
  @ApiOperation({ summary: 'Archive a SaaS subscription plan' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async archivePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanWireItem; requestId: string }> {
    const result = await this.orchestrator.archivePlan(requireActorId(actor), id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes an unused SaaS plan returning data: null (409 when active subscriptions exist). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete an unused SaaS subscription plan' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  async deletePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    const result = await this.orchestrator.deletePlan(requireActorId(actor), id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
