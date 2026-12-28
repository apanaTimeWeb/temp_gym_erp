// RESPONSIBILITY: Thin read-only HTTP controller for grievance list, stats, and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerGrievanceFormatQueryDto,
  ManagerGrievanceListQueryDto,
  ManagerGrievanceStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-dto/manager-grievance-resolution-query.dto';
import {
  GrievanceStatsResponseDto,
  GrievanceTicketResponseDto,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-dto/manager-grievance-resolution-response.dto';
import { GrievanceUnauthenticatedException } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-exceptions/manager-grievance-resolution.exceptions';
import {
  mapGrievanceDetailToRag,
  mapGrievanceListToRag,
  mapGrievanceStatsToRag,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-mappers/manager-grievance-resolution-rag.mapper';
import { ManagerGrievanceResolutionQueryService } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-services/manager-grievance-resolution-query.service';

import type {
  GrievanceListServiceResult,
  GrievanceStatsWire,
  GrievanceTicketWire,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static `/stats` declared strictly BEFORE `/:id`). */
@ApiTags('Manager — Grievance Resolution')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/grievance')
export class ManagerGrievanceResolutionQueryController {
  constructor(private readonly queryService: ManagerGrievanceResolutionQueryService) {}

  /** Returns branch-scoped grievance KPI counters (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<GrievanceStatsWire>(mapGrievanceStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch grievance queue KPI statistics' })
  @ApiResponse({ status: HttpStatus.OK, type: GrievanceStatsResponseDto })
  async fetchGrievanceStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerGrievanceStatsQueryDto,
  ): Promise<GrievanceStatsWire> {
    if (!actor) throw new GrievanceUnauthenticatedException();
    return this.queryService.fetchStats(query);
  }

  /** Lists paginated, filtered, and sorted branch grievances returning GrievanceTicket[] + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<GrievanceTicketWire[]>(mapGrievanceListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated branch grievance tickets' })
  @ApiResponse({ status: HttpStatus.OK, type: [GrievanceTicketResponseDto] })
  async fetchGrievances(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerGrievanceListQueryDto,
  ): Promise<GrievanceListServiceResult> {
    if (!actor) throw new GrievanceUnauthenticatedException();
    return this.queryService.findAllGrievances(query);
  }

  /** Fetches a single grievance ticket detail by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<GrievanceTicketWire>(mapGrievanceDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Grievance ticket UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch grievance ticket details by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: GrievanceTicketResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Grievance ticket not found.' })
  async fetchGrievanceById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerGrievanceFormatQueryDto,
  ): Promise<GrievanceTicketWire> {
    if (!actor) throw new GrievanceUnauthenticatedException();
    return this.queryService.findGrievanceByIdOrThrow(id);
  }
}
