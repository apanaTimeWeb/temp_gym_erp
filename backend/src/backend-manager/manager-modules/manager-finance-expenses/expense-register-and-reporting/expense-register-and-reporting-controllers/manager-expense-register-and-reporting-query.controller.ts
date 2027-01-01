// RESPONSIBILITY: Thin read-only HTTP controller owning GET /api/v1/manager/expenses (+ /stats, /:id) with RAG (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { MANAGER_EXPENSE_MESSAGES } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import {
  ExpenseFormatQueryDto,
  ExpenseListQueryDto,
  ExpenseStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-query.dto';
import {
  ManagerExpenseItemResponseDto,
  ManagerExpenseListResponseDto,
  ManagerExpenseStatsResponseDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-response.dto';
import { ManagerExpenseUnauthenticatedException } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-exceptions/manager-expense-register-and-reporting.exceptions';
import {
  mapExpenseDetailToRag,
  mapExpenseListToRag,
  mapExpenseStatsToRag,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-mappers/manager-expense-register-and-reporting-rag.mapper';
import { ManagerExpenseRegisterAndReportingQueryService } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-services/manager-expense-register-and-reporting-query.service';

import type {
  ExpenseListQueryResult,
  ManagerExpenseListWireData,
  ManagerExpenseStatsWireData,
  ManagerExpenseWireData,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller declaring /stats strictly BEFORE /:id to prevent route shadowing. */
@ApiTags('Manager — Expenses')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/expenses')
export class ManagerExpenseRegisterAndReportingQueryController {
  constructor(private readonly queryService: ManagerExpenseRegisterAndReportingQueryService) {}

  /** Lists paginated expenses matching filters (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ManagerExpenseListWireData>(mapExpenseListToRag)
  @Get()
  @ApiOperation({ summary: 'List branch expenses with filtering, sorting, and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerExpenseListResponseDto })
  async listExpenses(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ExpenseListQueryDto,
  ): Promise<ExpenseListQueryResult & { message: string }> {
    if (!actor) throw new ManagerExpenseUnauthenticatedException();
    const result = await this.queryService.listExpenses(query);
    return { ...result, message: MANAGER_EXPENSE_MESSAGES.LIST_FETCHED };
  }

  /** Aggregates integer minor-unit expense statistics (declared BEFORE /:id). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ManagerExpenseStatsWireData>(mapExpenseStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch expense summary statistics for caller branch' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerExpenseStatsResponseDto })
  async fetchStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ExpenseStatsQueryDto,
  ): Promise<ManagerExpenseStatsWireData> {
    if (!actor) throw new ManagerExpenseUnauthenticatedException();
    return this.queryService.getExpenseStats(query);
  }

  /** Fetches a single expense record by UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ManagerExpenseWireData>(mapExpenseDetailToRag)
  @Get(':id')
  @ApiOperation({ summary: 'Fetch single expense by UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerExpenseItemResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Expense not found.' })
  async fetchExpenseById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() _query: ExpenseFormatQueryDto,
  ): Promise<ManagerExpenseWireData> {
    if (!actor) throw new ManagerExpenseUnauthenticatedException();
    return this.queryService.getExpenseById(id);
  }
}
