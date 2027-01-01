// RESPONSIBILITY: Thin read-only HTTP controller for GET /api/v1/admin/hr/payrolls with RAG projection (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminPayrollsListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-query.dto';
import { PayrollsListDataResponseDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-response.dto';
import { PayrollUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-exceptions/admin-finance-payroll-management.exceptions';
import { mapPayrollsToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-mappers/admin-finance-payroll-management-rag.mapper';
import { AdminFinancePayrollManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-query.service';

import type {
  PayrollsListData,
  PayrollsListResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller owning strictly `GET /api/v1/admin/hr/payrolls`. */
@ApiTags('Admin — Finance Payroll Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr/payrolls')
export class AdminFinancePayrollManagementQueryController {
  constructor(private readonly queryService: AdminFinancePayrollManagementQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PayrollsListData>(mapPayrollsToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated monthly staff payroll runs' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollsListDataResponseDto })
  async fetchPayrolls(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminPayrollsListQueryDto,
  ): Promise<PayrollsListResult> {
    if (!actor) throw new PayrollUnauthenticatedException();
    return this.queryService.fetchPayrolls(query);
  }
}
