// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/reports/pnl{,/branch-references} (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  PnLBranchRefResponseDto,
  PnLReportResponseDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-dto/admin-finance-profit-and-loss-report-response.dto';
import { PnLReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-dto/admin-finance-profit-and-loss-report.dto';
import { PnLReportUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-exceptions/admin-finance-profit-and-loss-report.exceptions';
import { formatPnLReportAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-mappers/admin-finance-profit-and-loss-report-rag.mapper';
import { AdminFinanceProfitAndLossReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-services/admin-finance-profit-and-loss-report-query.service';

import type {
  PnLBranchRefsResult,
  PnLReportResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-types/admin-finance-profit-and-loss-report.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning strictly `GET /api/v1/admin/reports/pnl{,/branch-references}`. */
@ApiTags('Admin — Finance Profit & Loss Report')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/reports/pnl')
export class AdminFinanceProfitAndLossReportQueryController {
  constructor(private readonly queryService: AdminFinanceProfitAndLossReportQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PnLReportResult | string>((payload) =>
    typeof payload === 'string'
      ? payload
      : formatPnLReportAsRag(payload.data),
  )
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch Profit & Loss report statement with Rule 118 parity (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: PnLReportResponseDto })
  async fetchPnLReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: PnLReportQueryDto,
  ): Promise<PnLReportResult | string> {
    if (!actor) throw new PnLReportUnauthenticatedException();
    return this.queryService.fetchPnLReport(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('branch-references')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch tenant branch references for P&L report filter dropdown' })
  @ApiResponse({ status: HttpStatus.OK, type: [PnLBranchRefResponseDto] })
  async listBranchReferences(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<PnLBranchRefsResult> {
    if (!actor) throw new PnLReportUnauthenticatedException();
    return this.queryService.listBranchReferences();
  }
}
