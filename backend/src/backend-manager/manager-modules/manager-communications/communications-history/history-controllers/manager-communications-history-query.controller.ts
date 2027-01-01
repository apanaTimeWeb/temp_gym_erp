// RESPONSIBILITY: Thin read-only HTTP controller owning campaign history list and KPI endpoints with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  HistoryCampaignsQueryDto,
  HistoryFormatQueryDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-dto/manager-communications-history-query.dto';
import {
  HistoryCampaignsListResponseDto,
  HistoryKpiResponseDto,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-dto/manager-communications-history-response.dto';
import { HistoryUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-exceptions/manager-communications-history.exceptions';
import {
  mapHistoryCampaignsToRag,
  mapHistoryKpisToRag,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-mappers/manager-communications-history-rag.mapper';
import { ManagerCommHistoryQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-services/manager-communications-history-query.service';

import type {
  HistoryCampaignsListPayload,
  HistoryCampaignsListServiceResult,
  HistoryKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Strictly read-only query controller owning GET campaigns and GET kpis 1:1. */
@ApiTags('Manager — Communications History')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/communications')
export class ManagerCommHistoryQueryController {
  constructor(private readonly queryService: ManagerCommHistoryQueryService) {}

  /** Lists paginated campaign history returning { campaigns, total } + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<HistoryCampaignsListPayload>(mapHistoryCampaignsToRag)
  @Get('campaigns')
  @ApiOperation({ summary: 'List paginated branch campaign history' })
  @ApiResponse({ status: HttpStatus.OK, type: HistoryCampaignsListResponseDto })
  async fetchCampaigns(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: HistoryCampaignsQueryDto,
  ): Promise<HistoryCampaignsListServiceResult> {
    if (!actor) throw new HistoryUnauthenticatedException();
    return this.queryService.findCampaigns(query);
  }

  /** Fetches communication KPI summary computed from tenant-scoped database rows (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<HistoryKpiWire>(mapHistoryKpisToRag)
  @Get('kpis')
  @ApiOperation({ summary: 'Fetch communication KPI metrics for caller branch' })
  @ApiResponse({ status: HttpStatus.OK, type: HistoryKpiResponseDto })
  async fetchKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: HistoryFormatQueryDto,
  ): Promise<HistoryKpiWire> {
    if (!actor) throw new HistoryUnauthenticatedException();
    return this.queryService.getKpis();
  }
}
