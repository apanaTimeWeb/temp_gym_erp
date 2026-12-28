// RESPONSIBILITY: Thin read-only HTTP controller for inquiries list, stats, plan lookups, and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerInquiriesFormatQueryDto,
  ManagerInquiriesListQueryDto,
  ManagerInquiriesStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-query.dto';
import {
  InquiryListDataResponseDto,
  InquiryPlanOptionResponseDto,
  InquiryPlanSnapshotResponseDto,
  InquiryResponseDto,
  InquiryStatsResponseDto,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-response.dto';
import { InquiryUnauthenticatedException } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-exceptions/manager-inquiries-pipeline.exceptions';
import {
  mapInquiriesListToRag,
  mapInquiryDetailToRag,
  mapInquiryPlansSnapshotToRag,
  mapInquiryPlansToRag,
  mapInquiryStatsToRag,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-mappers/manager-inquiries-pipeline-rag.mapper';
import { ManagerInquiriesPipelineQueryService } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-services/manager-inquiries-pipeline-query.service';

import type {
  InquiryListDataWire,
  InquiryListServiceResult,
  InquiryPlanOptionWire,
  InquiryPlanSnapshotWire,
  InquiryStatsWire,
  InquiryWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static `/stats`, `/plans`, `/plans-snapshot` declared strictly BEFORE `/:id`). */
@ApiTags('Manager — Inquiries Pipeline')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/inquiries')
export class ManagerInquiriesPipelineQueryController {
  constructor(private readonly queryService: ManagerInquiriesPipelineQueryService) {}

  /** Returns branch-scoped pipeline KPI counters (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<InquiryStatsWire>(mapInquiryStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch inquiry pipeline KPI statistics' })
  @ApiResponse({ status: HttpStatus.OK, type: InquiryStatsResponseDto })
  async fetchInquiryStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerInquiriesStatsQueryDto,
  ): Promise<InquiryStatsWire> {
    if (!actor) throw new InquiryUnauthenticatedException();
    return this.queryService.fetchStats(query);
  }

  /** Lists active membership plan names for inquiry interest dropdown (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<InquiryPlanOptionWire[]>(mapInquiryPlansToRag)
  @Get('plans')
  @ApiOperation({ summary: 'List active membership plan name options' })
  @ApiResponse({ status: HttpStatus.OK, type: [InquiryPlanOptionResponseDto] })
  async fetchInquiryPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerInquiriesFormatQueryDto,
  ): Promise<InquiryPlanOptionWire[]> {
    if (!actor) throw new InquiryUnauthenticatedException();
    return this.queryService.fetchPlans();
  }

  /** Lists active membership plan pricing snapshots in minor units (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<InquiryPlanSnapshotWire[]>(mapInquiryPlansSnapshotToRag)
  @Get('plans-snapshot')
  @ApiOperation({ summary: 'List active membership plan pricing snapshots (minor units)' })
  @ApiResponse({ status: HttpStatus.OK, type: [InquiryPlanSnapshotResponseDto] })
  async fetchInquiryPlansSnapshot(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerInquiriesFormatQueryDto,
  ): Promise<InquiryPlanSnapshotWire[]> {
    if (!actor) throw new InquiryUnauthenticatedException();
    return this.queryService.fetchPlansSnapshot();
  }

  /** Lists paginated, filtered, and sorted branch inquiries (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<InquiryListDataWire>(mapInquiriesListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated branch inquiries' })
  @ApiResponse({ status: HttpStatus.OK, type: InquiryListDataResponseDto })
  async fetchInquiries(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerInquiriesListQueryDto,
  ): Promise<InquiryListServiceResult> {
    if (!actor) throw new InquiryUnauthenticatedException();
    return this.queryService.findAllInquiries(query);
  }

  /** Fetches a single inquiry detail by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<InquiryWire>(mapInquiryDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Inquiry UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch inquiry details by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: InquiryResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Inquiry not found.' })
  async fetchInquiryById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerInquiriesFormatQueryDto,
  ): Promise<InquiryWire> {
    if (!actor) throw new InquiryUnauthenticatedException();
    return this.queryService.findInquiryByIdOrThrow(id);
  }
}
