// RESPONSIBILITY: Thin read-only HTTP controller for maintenance list, stats, and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Optional, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  ManagerMaintenanceFormatQueryDto,
  ManagerMaintenanceListQueryDto,
  ManagerMaintenanceStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-dto/manager-maintenance-requests-query.dto';
import {
  MaintenanceStatsResponseDto,
  MaintenanceTicketResponseDto,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-dto/manager-maintenance-requests-response.dto';
import { MaintenanceUnauthenticatedException } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-exceptions/manager-maintenance-requests.exceptions';
import {
  mapMaintenanceDetailToRag,
  mapMaintenanceListToRag,
  mapMaintenanceStatsToRag,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-mappers/manager-maintenance-requests-rag.mapper';
import { ManagerMaintenanceRequestsQueryService } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-services/manager-maintenance-requests-query.service';

import type {
  MaintenanceListServiceResult,
  MaintenanceStatsWire,
  MaintenanceTicketWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static `/stats` declared strictly BEFORE `/:id`). */
@ApiTags('Manager — Maintenance Requests')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/maintenance')
export class ManagerMaintenanceRequestsQueryController {
  constructor(
    private readonly queryService: ManagerMaintenanceRequestsQueryService,
    @Optional() private readonly tenantContext?: TenantContextService,
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
  ) {}

  /** Lists non-deleted branch equipment read-only so managers can select real assets when logging issues. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('equipment')
  @ApiOperation({ summary: 'List active equipment in manager branch' })
  async listBranchEquipment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<Array<{ id: string; name: string; assetCode: string | null; category: string; quantity: number; status: string }>> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    if (!this.tenantContext || !this.tenantDbManager) return [];
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = extractReturningRows<Record<string, unknown>>(
      await ds.query(
        `SELECT "id", "name", "asset_code", "category", "quantity", "status"::text AS "status"
         FROM "equipment"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
         ORDER BY "name" ASC`,
        [gymId, branchId],
      ),
    );
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name ?? ''),
      assetCode: r.asset_code ? String(r.asset_code) : null,
      category: String(r.category ?? 'GENERAL'),
      quantity: Math.max(0, Math.trunc(Number(r.quantity ?? 1))),
      status: String(r.status ?? 'ACTIVE'),
    }));
  }

  /** Returns branch-scoped maintenance KPI counters (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<MaintenanceStatsWire>(mapMaintenanceStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch maintenance queue KPI statistics' })
  @ApiResponse({ status: HttpStatus.OK, type: MaintenanceStatsResponseDto })
  async fetchMaintenanceStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerMaintenanceStatsQueryDto,
  ): Promise<MaintenanceStatsWire> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    return this.queryService.fetchStats(query);
  }

  /** Lists paginated, filtered, and sorted branch maintenance requests returning MaintenanceTicket[] + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<MaintenanceTicketWire[]>(mapMaintenanceListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated branch maintenance requests' })
  @ApiResponse({ status: HttpStatus.OK, type: [MaintenanceTicketResponseDto] })
  async fetchMaintenanceRequests(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerMaintenanceListQueryDto,
  ): Promise<MaintenanceListServiceResult> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    return this.queryService.findAllMaintenanceRequests(query);
  }

  /** Fetches a single maintenance ticket detail by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<MaintenanceTicketWire>(mapMaintenanceDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Maintenance ticket UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch maintenance ticket details by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: MaintenanceTicketResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Maintenance ticket not found.' })
  async fetchMaintenanceById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerMaintenanceFormatQueryDto,
  ): Promise<MaintenanceTicketWire> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    return this.queryService.findMaintenanceByIdOrThrow(id);
  }
}
