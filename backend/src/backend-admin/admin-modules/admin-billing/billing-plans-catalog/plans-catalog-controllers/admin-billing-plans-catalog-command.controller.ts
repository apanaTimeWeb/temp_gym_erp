// RESPONSIBILITY: Thin command controller for createPlan, updatePlan, and deletePlan RPC endpoints (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { PlanResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-dto/admin-billing-plans-catalog-response.dto';
import {
  CreatePlanDto,
  DecideAdminChangeRequestDto,
  DeletePlanDto,
  UpdatePlanDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-dto/admin-billing-plans-catalog-write.dto';
import { PlansUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-exceptions/admin-billing-plans-catalog.exceptions';
import { AdminBillingPlansCatalogChangeRequestsService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-change-requests.service';
import { AdminBillingPlansCatalogOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-orchestrator.service';

import type { PlanWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller matching exact FE RPC contract with UUIDv4 Idempotency-Key. */
@ApiTags('Admin — Billing Plans Catalog')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/plans')
export class AdminBillingPlansCatalogCommandController {
  constructor(
    private readonly orchestrator: AdminBillingPlansCatalogOrchestratorService,
    private readonly changeRequestsService: AdminBillingPlansCatalogChangeRequestsService,
  ) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('change-requests/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Membership change request UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Approve or reject a pending membership change request and apply subscription updates atomically' })
  async decideChangeRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() body: DecideAdminChangeRequestDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { requestId: string; status: string; applied: boolean }; requestId: string }> {
    if (!actor) throw new PlansUnauthenticatedException();
    const result = await this.changeRequestsService.decideChangeRequest(actor, id, body?.status, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('createPlan')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a gym membership plan (all 4 duration prices required)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: PlanResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate code or idempotency mismatch.' })
  async createPlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreatePlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanWire; requestId: string }> {
    if (!actor) throw new PlansUnauthenticatedException();
    const result = await this.orchestrator.createPlan(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('updatePlan')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update an existing gym membership plan' })
  @ApiResponse({ status: HttpStatus.OK, type: PlanResponseDto })
  async updatePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpdatePlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlanWire; requestId: string }> {
    if (!actor) throw new PlansUnauthenticatedException();
    const result = await this.orchestrator.updatePlan(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete('deletePlan')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Soft-delete a membership plan (409 if active/pending/frozen subscriptions exist)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Plan deleted (data: null).' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Plan in use or idempotency mismatch.' })
  async deletePlan(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: DeletePlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new PlansUnauthenticatedException();
    const result = await this.orchestrator.deletePlan(actor, dto.id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
