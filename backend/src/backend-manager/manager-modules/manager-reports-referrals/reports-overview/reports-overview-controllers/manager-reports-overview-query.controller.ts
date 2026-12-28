// RESPONSIBILITY: Thin read-only HTTP controller owning GET /api/v1/manager/reports/summary with RAG projection (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ReportsSummaryQueryDto } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-dto/manager-reports-overview-query.dto';
import { ReportsSummaryResponseDto } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-dto/manager-reports-overview-response.dto';
import { ReportsOverviewUnauthenticatedException } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-exceptions/manager-reports-overview.exceptions';
import { mapReportsSummaryToRag } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-mappers/manager-reports-overview-rag.mapper';
import { ManagerReportsOverviewQueryService } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-services/manager-reports-overview-query.service';

import type { ReportSummaryWireData } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-types/manager-reports-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/manager/reports/summary 1:1. */
@ApiTags('Manager — Reports Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/reports')
export class ManagerReportsOverviewQueryController {
  constructor(private readonly queryService: ManagerReportsOverviewQueryService) {}

  /** Fetches single-branch KPI, P&L, attendance, churn, expense & trainer analytics (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ReportSummaryWireData>(mapReportsSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Fetch manager reports summary analytics' })
  @ApiResponse({ status: HttpStatus.OK, type: ReportsSummaryResponseDto })
  async fetchSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ReportsSummaryQueryDto,
  ): Promise<ReportSummaryWireData> {
    if (!actor) throw new ReportsOverviewUnauthenticatedException();
    return this.queryService.getSummary(query);
  }
}
