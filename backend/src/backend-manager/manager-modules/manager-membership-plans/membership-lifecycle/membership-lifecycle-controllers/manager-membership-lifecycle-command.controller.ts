// RESPONSIBILITY: Thin command HTTP controller for plans CRUD, change requests, and lifecycle actions (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> PlansService/Orchestrator -> ApiSuccess<T>.

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ActivateMembershipDto,
  CancelMembershipDto,
  CreateMembershipChangeRequestDto,
  DecideChangeRequestDto,
  FreezeMembershipDto,
  RenewMembershipDto,
  TransferMembershipBranchDto,
  UnfreezeMembershipDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-actions.dto';
import {
  CreateManagerPlanDto,
  UpdateManagerPlanDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-plan.dto';
import {
  ChangeRequestResponseDto,
  PlanDeleteResponseDto,
  PlanResponseDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-response.dto';
import { MembershipUnauthenticatedException } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions';
import { ManagerMembershipLifecycleOrchestratorService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-orchestrator.service';
import { ManagerMembershipLifecyclePlansService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-plans.service';
import { ManagerMembershipLifecycleTransitionsService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-transitions.service';

import type {
  ChangeRequestResultWire,
  PlanDeleteResultWire,
  PlanWire,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 7 membership-lifecycle mutations. */
@ApiTags('Manager — Membership Plans & Lifecycle')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/plans')
export class ManagerMembershipLifecycleCommandController {
  constructor(
    private readonly plansService: ManagerMembershipLifecyclePlansService,
    private readonly orchestrator: ManagerMembershipLifecycleOrchestratorService,
    private readonly transitions: ManagerMembershipLifecycleTransitionsService,
  ) {}

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post('change-requests')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Submit a plan change request' })
  @ApiResponse({ status: HttpStatus.CREATED, type: ChangeRequestResponseDto })
  async createChangeRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: CreateMembershipChangeRequestDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ChangeRequestResultWire; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.plansService.createChangeRequest(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post('membership-activate')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Activate member subscription' })
  async activateMembership(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: ActivateMembershipDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: Record<string, never>; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.orchestrator.activateMembership(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post('membership-renew')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Renew member subscription' })
  async renewMembership(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: RenewMembershipDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: Record<string, never>; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.orchestrator.renewMembership(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post('membership-freeze')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Freeze active member subscription' })
  async freezeMembership(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: FreezeMembershipDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: Record<string, never>; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.orchestrator.freezeMembership(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post('membership-unfreeze')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Unfreeze member subscription and extend expiry' })
  async unfreezeMembership(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: UnfreezeMembershipDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { extendedDays: number; newEndDate: string }; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.transitions.unfreezeMembership(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post('membership-cancel')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Cancel active, frozen, or pending member subscription' })
  async cancelMembership(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: CancelMembershipDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { subscriptionId: string; status: string }; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.transitions.cancelMembership(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post('membership-branch-transfer')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Transfer member and active subscriptions to another branch' })
  async transferMembershipBranch(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: TransferMembershipBranchDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { memberId: string; targetBranchId: string; transferredSubscriptions: number }; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.transitions.transferBranch(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiOperation({ summary: 'Create a membership plan' })
  @ApiResponse({ status: HttpStatus.CREATED, type: PlanResponseDto })
  async createPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Body() dto: CreateManagerPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanWire; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.plansService.createPlan(actor, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Patch('change-requests/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Approve or reject a pending plan change request (IMP-0048)' })
  async decideChangeRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() body: DecideChangeRequestDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { requestId: string; status: string }; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.plansService.decideChangeRequest(actor, id, body?.status, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Update a membership plan' }) @ApiResponse({ status: HttpStatus.OK, type: PlanResponseDto })
  async updatePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Param('id') id: string, @Body() dto: UpdateManagerPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanWire; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.plansService.updatePlan(actor, id, dto, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }

  @Idempotent() @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE) @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Soft-delete a membership plan' }) @ApiResponse({ status: HttpStatus.OK, type: PlanDeleteResponseDto })
  async deletePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined, @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined, @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanDeleteResultWire; requestId: string }> {
    if (!actor) throw new MembershipUnauthenticatedException();
    const r = await this.plansService.deletePlan(actor, id, key ?? altKey);
    res.status(r.statusCode);
    if (r.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return r.body;
  }
}
