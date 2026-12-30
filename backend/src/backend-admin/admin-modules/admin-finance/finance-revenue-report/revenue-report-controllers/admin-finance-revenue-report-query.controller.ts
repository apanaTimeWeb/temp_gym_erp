// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/reports/revenue{,/branch-references} (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  RevenueBranchRefResponseDto,
  RevenueReportResponseDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-dto/admin-finance-revenue-report-response.dto';
import { RevenueReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-dto/admin-finance-revenue-report.dto';
import { RevenueReportUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-exceptions/admin-finance-revenue-report.exceptions';
import { formatRevenueReportAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-mappers/admin-finance-revenue-report-rag.mapper';
import { AdminFinanceRevenueReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-services/admin-finance-revenue-report-query.service';

import type {
  RevenueBranchRefsResult,
  RevenueReportResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning strictly `GET /api/v1/admin/reports/revenue{,/branch-references}`. */
@ApiTags('Admin — Finance Revenue Report')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/reports/revenue')
export class AdminFinanceRevenueReportQueryController {
  constructor(private readonly queryService: AdminFinanceRevenueReportQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<RevenueReportResult | string>((payload) =>
    typeof payload === 'string'
      ? payload
      : formatRevenueReportAsRag(payload.data),
  )
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch revenue report with Rule 118 method/refund/expense parity (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: RevenueReportResponseDto })
  async fetchRevenueReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: RevenueReportQueryDto,
  ): Promise<RevenueReportResult | string> {
    if (!actor) throw new RevenueReportUnauthenticatedException();
    return this.queryService.fetchRevenueReport(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('branch-references')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch tenant branch references for revenue report filter dropdown' })
  @ApiResponse({ status: HttpStatus.OK, type: [RevenueBranchRefResponseDto] })
  async listBranchReferences(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<RevenueBranchRefsResult> {
    if (!actor) throw new RevenueReportUnauthenticatedException();
    return this.queryService.listBranchReferences();
  }
}
