// RESPONSIBILITY: Thin command HTTP controller owning POST, PATCH /:id, DELETE /:id on /api/v1/manager/expenses (Rules 9, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache.

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerExpenseDeleteResponseDto,
  ManagerExpenseItemResponseDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-response.dto';
import {
  CreateManagerExpenseDto,
  UpdateManagerExpenseDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-write.dto';
import { ManagerExpenseUnauthenticatedException } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-exceptions/manager-expense-register-and-reporting.exceptions';
import { ManagerExpenseRegisterAndReportingOrchestratorService } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-services/manager-expense-register-and-reporting-orchestrator.service';

import type {
  ExpenseCommandEnvelope,
  ManagerExpenseWireData,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key on all expense mutations. */
@ApiTags('Manager — Expenses')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/expenses')
export class ManagerExpenseRegisterAndReportingCommandController {
  constructor(private readonly orchestrator: ManagerExpenseRegisterAndReportingOrchestratorService) {}

  /** Creates a branch expense record idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a branch expense record' })
  @ApiResponse({ status: HttpStatus.CREATED, type: ManagerExpenseItemResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate reference or idempotency mismatch.' })
  async createExpense(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateManagerExpenseDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ExpenseCommandEnvelope<ManagerExpenseWireData>> {
    if (!actor) throw new ManagerExpenseUnauthenticatedException();
    const result = await this.orchestrator.createExpense(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an expense (including mark-as-paid via status='PAID'). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update a branch expense record' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerExpenseItemResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Expense not found.' })
  async updateExpense(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateManagerExpenseDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ExpenseCommandEnvelope<ManagerExpenseWireData>> {
    if (!actor) throw new ManagerExpenseUnauthenticatedException();
    const result = await this.orchestrator.updateExpense(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes a branch expense record idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Soft-delete a branch expense record' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerExpenseDeleteResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Expense not found.' })
  async deleteExpense(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ExpenseCommandEnvelope<{ id: string }>> {
    if (!actor) throw new ManagerExpenseUnauthenticatedException();
    const result = await this.orchestrator.deleteExpense(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
