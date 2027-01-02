// RESPONSIBILITY: Exposes idempotent CQRS command endpoints for Admin branch create, edit, and status transitions (Rules 9, 12, 44, 48, 83, 103, 116).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> OrchestratorService -> ApiSuccess<T> (with X-Cache replay header).

import { Body, Controller, Delete, Headers, HttpStatus, Optional, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CreateBranchDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-create.dto';
import {
  CreateEquipmentDto,
  UpdateEquipmentDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-equipment.dto';
import { AdminGymsBranchesDirectoryResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-response.dto';
import {
  UpdateBranchDto,
  UpdateBranchStatusDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-update.dto';
import { AdminGymsBranchesDirectoryUnauthenticatedException } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';
import { AdminGymsBranchesDirectoryEquipmentService, type EquipmentWire } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-equipment.service';
import { AdminGymsBranchesDirectoryOrchestratorService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-orchestrator.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

type BranchCommandEnvelope = {
  success: true;
  message: string;
  data: AdminGymsBranchesDirectoryResponseDto;
  requestId: string;
};

/** CQRS-lite command controller owning Admin branch create, metadata update, and active/inactive lifecycle routes. */
@ApiTags('Admin — Branches Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/branches')
export class AdminGymsBranchesDirectoryCommandController {
  constructor(
    private readonly orchestrator: AdminGymsBranchesDirectoryOrchestratorService,
    @Optional() private readonly equipmentService?: AdminGymsBranchesDirectoryEquipmentService,
  ) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('equipment')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Add equipment asset to a branch' })
  async createEquipment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateEquipmentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: EquipmentWire; requestId: string }> {
    if (!actor || !this.equipmentService) throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    const result = await this.equipmentService.createEquipment(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('equipment/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update equipment asset metadata or status' })
  async updateEquipment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateEquipmentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: EquipmentWire; requestId: string }> {
    if (!actor || !this.equipmentService) throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    const result = await this.equipmentService.updateEquipment(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete('equipment/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Soft-delete an equipment asset' })
  async deleteEquipment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string }; requestId: string }> {
    if (!actor || !this.equipmentService) throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    const result = await this.equipmentService.deleteEquipment(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Creates a new branch enforcing SaaS plan branch_limit quota and unique branch code. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 generated once per create intent.' })
  @ApiOperation({ summary: 'Create a new gym branch within the tenant plan branch_limit quota' })
  @ApiResponse({ status: HttpStatus.CREATED, type: AdminGymsBranchesDirectoryResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error or missing Idempotency-Key.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate code, plan branch_limit reached, or idempotency mismatch.' })
  async createBranch(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateBranchDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BranchCommandEnvelope> {
    if (!actor) throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    const result = await this.orchestrator.createBranch(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Updates mutable branch metadata scoped strictly to the authenticated tenant gym. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':branchId')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 generated once per update intent.' })
  @ApiParam({ name: 'branchId', description: 'Branch UUID scoped to the authenticated gym.' })
  @ApiOperation({ summary: 'Update mutable metadata for an existing gym branch' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminGymsBranchesDirectoryResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID, empty update, or validation error.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found for this tenant.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate branch code or idempotency mismatch.' })
  async updateBranch(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('branchId') branchId: string,
    @Body() dto: UpdateBranchDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BranchCommandEnvelope> {
    if (!actor) throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    const result = await this.orchestrator.updateBranch(branchId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Activates or deactivates a branch enforcing plan branch_limit on reactivate and last-active guard on deactivate. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':branchId/status')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 generated once per status change intent.' })
  @ApiParam({ name: 'branchId', description: 'Branch UUID scoped to the authenticated gym.' })
  @ApiOperation({ summary: 'Activate or deactivate a gym branch' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminGymsBranchesDirectoryResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID or status payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found for this tenant.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Last active branch, plan branch_limit reached, or duplicate status.' })
  async updateBranchStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('branchId') branchId: string,
    @Body() dto: UpdateBranchStatusDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BranchCommandEnvelope> {
    if (!actor) throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    const result = await this.orchestrator.updateBranchStatus(branchId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
