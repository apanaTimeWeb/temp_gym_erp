// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/reports/payroll{,/branch-references} (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  PayrollBranchRefResponseDto,
  PayrollReportResponseDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-dto/admin-finance-payroll-report-response.dto';
import { PayrollReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-dto/admin-finance-payroll-report.dto';
import { PayrollReportUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-exceptions/admin-finance-payroll-report.exceptions';
import { formatPayrollReportAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-mappers/admin-finance-payroll-report-rag.mapper';
import { AdminFinancePayrollReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-services/admin-finance-payroll-report-query.service';

import type {
  PayrollBranchRefsResult,
  PayrollReportResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-types/admin-finance-payroll-report.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning strictly `GET /api/v1/admin/reports/payroll{,/branch-references}`. */
@ApiTags('Admin — Finance Payroll Report')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/reports/payroll')
export class AdminFinancePayrollReportQueryController {
  constructor(private readonly queryService: AdminFinancePayrollReportQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PayrollReportResult | string>((payload) =>
    typeof payload === 'string'
      ? payload
      : formatPayrollReportAsRag(payload.data.payrollSummary),
  )
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch branch-wise payroll report (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollReportResponseDto })
  async fetchPayrollReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: PayrollReportQueryDto,
  ): Promise<PayrollReportResult | string> {
    if (!actor) throw new PayrollReportUnauthenticatedException();
    return this.queryService.fetchPayrollReport(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('branch-references')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch tenant branch references for payroll report filter dropdown' })
  @ApiResponse({ status: HttpStatus.OK, type: [PayrollBranchRefResponseDto] })
  async listBranchReferences(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<PayrollBranchRefsResult> {
    if (!actor) throw new PayrollReportUnauthenticatedException();
    return this.queryService.listBranchReferences();
  }
}
