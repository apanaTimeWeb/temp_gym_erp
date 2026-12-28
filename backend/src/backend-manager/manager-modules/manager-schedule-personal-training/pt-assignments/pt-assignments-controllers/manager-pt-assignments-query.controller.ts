// RESPONSIBILITY: Thin read-only HTTP controller for PT KPIs, workload, packages & assignments with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  PtAssignmentResponseDto,
  PtAssignmentsListResponseDto,
  PtDashboardKpisResponseDto,
  PtPackageResponseDto,
  PtTrainerWorkloadResponseDto,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-dto/manager-pt-assignments-response.dto';
import {
  ManagerPtAssignmentsListQueryDto,
  ManagerPtFormatQueryDto,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-dto/manager-pt-assignments.dto';
import { PtUnauthenticatedException } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-exceptions/manager-pt-assignments.exceptions';
import {
  mapPtAssignmentDetailToRag,
  mapPtAssignmentsListToRag,
  mapPtKpisToRag,
  mapPtPackagesToRag,
  mapPtWorkloadToRag,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-mappers/manager-pt-assignments-rag.mapper';
import { ManagerPtAssignmentsQueryService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-services/manager-pt-assignments-query.service';

import type {
  PtAssignmentListServiceResult,
  PtAssignmentWire,
  PtDashboardKpisWire,
  PtPackageWire,
  PtTrainerWorkloadWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller serving `/api/v1/manager/pt/{kpis,workload,packages,assignments}`. */
@ApiTags('Manager — Personal Training Assignments')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/pt')
export class ManagerPtAssignmentsQueryController {
  constructor(private readonly queryService: ManagerPtAssignmentsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PtDashboardKpisWire>(mapPtKpisToRag)
  @Get('kpis')
  @ApiOperation({ summary: 'Fetch PT dashboard KPIs for caller branch' })
  @ApiResponse({ status: HttpStatus.OK, type: PtDashboardKpisResponseDto })
  async fetchKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerPtFormatQueryDto,
  ): Promise<PtDashboardKpisWire> {
    if (!actor) throw new PtUnauthenticatedException();
    return this.queryService.fetchKpis();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PtTrainerWorkloadWire[]>(mapPtWorkloadToRag)
  @Get('workload')
  @ApiOperation({ summary: 'Fetch trainer PT workload and ratings for caller branch' })
  @ApiResponse({ status: HttpStatus.OK, type: [PtTrainerWorkloadResponseDto] })
  async fetchWorkload(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerPtFormatQueryDto,
  ): Promise<PtTrainerWorkloadWire[]> {
    if (!actor) throw new PtUnauthenticatedException();
    return this.queryService.fetchWorkload();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PtPackageWire[]>(mapPtPackagesToRag)
  @Get('packages')
  @ApiOperation({ summary: 'List branch PT packages' })
  @ApiResponse({ status: HttpStatus.OK, type: [PtPackageResponseDto] })
  async fetchPackages(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerPtFormatQueryDto,
  ): Promise<PtPackageWire[]> {
    if (!actor) throw new PtUnauthenticatedException();
    return this.queryService.fetchPackages();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ readonly assignments: PtAssignmentWire[]; readonly total: number }>(mapPtAssignmentsListToRag)
  @Get('assignments')
  @ApiOperation({ summary: 'List paginated branch PT assignments' })
  @ApiResponse({ status: HttpStatus.OK, type: PtAssignmentsListResponseDto })
  async fetchAssignments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerPtAssignmentsListQueryDto,
  ): Promise<PtAssignmentListServiceResult> {
    if (!actor) throw new PtUnauthenticatedException();
    return this.queryService.findAllAssignments(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PtAssignmentWire>(mapPtAssignmentDetailToRag)
  @Get('assignments/:id')
  @ApiParam({ name: 'id', description: 'PT assignment UUID.' })
  @ApiOperation({ summary: 'Fetch PT assignment detail by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: PtAssignmentResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'PT assignment not found.' })
  async fetchAssignmentById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerPtFormatQueryDto,
  ): Promise<PtAssignmentWire> {
    if (!actor) throw new PtUnauthenticatedException();
    return this.queryService.findAssignmentByIdOrThrow(id);
  }
}
