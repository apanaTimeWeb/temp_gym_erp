// RESPONSIBILITY: Thin read-only HTTP controller for maintenance list, stats, and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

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
  constructor(private readonly queryService: ManagerMaintenanceRequestsQueryService) {}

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
