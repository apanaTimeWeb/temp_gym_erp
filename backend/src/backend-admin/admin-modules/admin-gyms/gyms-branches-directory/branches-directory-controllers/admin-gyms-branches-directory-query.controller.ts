// RESPONSIBILITY: Exposes read-only HTTP endpoints for Admin Branches Directory with RAG projection (Rules 9, 12, 26, 48, 83, 116, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Optional, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminGymsBranchesDirectoryQueryDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-query.dto';
import { AdminGymsBranchesDirectoryResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-response.dto';
import { AdminGymsBranchesDirectoryUnauthenticatedException } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';
import {
  mapBranchDetailToRag,
  mapBranchListToRag,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-mappers/admin-gyms-branches-directory-rag.mapper';
import { AdminGymsBranchesDirectoryEquipmentService, type EquipmentWire } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-equipment.service';
import { AdminGymsBranchesDirectoryQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-query.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/**
 * CQRS-lite query controller for `admin-gyms/gyms-branches-directory`.
 * Paired with `AdminGymsBranchesDirectoryCommandController` for branch create, update, and status mutations.
 */
@ApiTags('Admin — Branches Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/branches')
export class AdminGymsBranchesDirectoryQueryController {
  constructor(
    private readonly queryService: AdminGymsBranchesDirectoryQueryService,
    @Optional() private readonly equipmentService?: AdminGymsBranchesDirectoryEquipmentService,
  ) {}

  /** Lists non-deleted gym equipment inventory (optional branchId filter). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('equipment')
  @ApiOperation({ summary: 'List gym equipment inventory across branches' })
  async listEquipment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query('branchId') branchId?: string,
  ): Promise<EquipmentWire[]> {
    if (!actor) throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    return this.equipmentService ? this.equipmentService.listEquipment(branchId) : [];
  }

  /**
   * Lists all non-deleted branches for the authenticated gym with Rule 118 P&L metrics.
   * Supports `?format=rag` markdown projection with PII masking (Rule 117).
   */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<readonly AdminGymsBranchesDirectoryResponseDto[]>(mapBranchListToRag)
  @Get('fetchBranches')
  @ApiOperation({ summary: 'List gym branches with date-windowed financial and occupancy summaries' })
  @ApiResponse({
    status: HttpStatus.OK,
    type: [AdminGymsBranchesDirectoryResponseDto],
    description: 'Branch directory loaded.',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters or custom date range.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  async fetchBranches(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminGymsBranchesDirectoryQueryDto,
  ): Promise<AdminGymsBranchesDirectoryResponseDto[]> {
    if (!actor) {
      throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    }
    return this.queryService.findAllBranches(query);
  }

  /**
   * Loads one branch detail aggregate including revenue, expense, staff, and member drawer breakdowns.
   * Supports `?format=rag` markdown projection with PII masking (Rule 117).
   */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AdminGymsBranchesDirectoryResponseDto>(mapBranchDetailToRag)
  @Get(':branchId')
  @ApiOperation({ summary: 'Get single branch detail and drawer breakdown collections' })
  @ApiParam({ name: 'branchId', description: 'Branch UUID scoped to the authenticated gym.' })
  @ApiResponse({
    status: HttpStatus.OK,
    type: AdminGymsBranchesDirectoryResponseDto,
    description: 'Branch detail loaded.',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branchId UUID or custom date range.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found for this tenant.' })
  async fetchBranchDetail(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('branchId') branchId: string,
    @Query() query: AdminGymsBranchesDirectoryQueryDto,
  ): Promise<AdminGymsBranchesDirectoryResponseDto> {
    if (!actor) {
      throw new AdminGymsBranchesDirectoryUnauthenticatedException();
    }
    return this.queryService.findBranchByIdOrThrow(branchId, query);
  }
}
