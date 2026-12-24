// RESPONSIBILITY: Thin read-only HTTP controller for /api/v1/admin/finance/expenses* with safe RAG projections (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminExpensesListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-dto/admin-finance-expenses-query.dto';
import { ExpensesListDataResponseDto } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-dto/admin-finance-expenses-response.dto';
import { ExpensesUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-exceptions/admin-finance-expenses.exceptions';
import { mapExpensesToRag } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-mappers/admin-finance-expenses-rag.mapper';
import { AdminFinanceExpensesQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-services/admin-finance-expenses-query.service';

import type {
  ExpensesListData,
  ExpensesListResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning strictly `/api/v1/admin/finance/expenses*` (summary belongs to `finance-summary`). */
@ApiTags('Admin — Finance Expenses')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/finance/expenses')
export class AdminFinanceExpensesQueryController {
  constructor(private readonly queryService: AdminFinanceExpensesQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ExpensesListData>(mapExpensesToRag)
  @Get('fetchExpenses')
  @ApiOperation({ summary: 'List paginated gym expenses with Rule 109/118 BIGINT totals and branch names' })
  @ApiResponse({ status: HttpStatus.OK, type: ExpensesListDataResponseDto })
  async fetchExpenses(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminExpensesListQueryDto,
  ): Promise<ExpensesListResult> {
    if (!actor) throw new ExpensesUnauthenticatedException();
    return this.queryService.fetchExpenses(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ExpensesListData>(mapExpensesToRag)
  @Get()
  @ApiOperation({ summary: 'Root alias for paginated gym expenses list' })
  @ApiResponse({ status: HttpStatus.OK, type: ExpensesListDataResponseDto })
  async fetchExpensesRoot(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminExpensesListQueryDto,
  ): Promise<ExpensesListResult> {
    if (!actor) throw new ExpensesUnauthenticatedException();
    return this.queryService.fetchExpenses(query);
  }
}
