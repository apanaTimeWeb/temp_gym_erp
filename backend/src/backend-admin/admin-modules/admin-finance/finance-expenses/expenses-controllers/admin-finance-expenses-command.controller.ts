// RESPONSIBILITY: Thin command controller for Admin expense approval and rejection enforcing UUIDv4 Idempotency-Key (Rules 12, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> CommandService -> ApiSuccess.

import { Body, Controller, Headers, HttpStatus, Param, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminExpenseDecisionDto } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-dto/admin-finance-expenses-decision.dto';
import { ExpensesUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-exceptions/admin-finance-expenses.exceptions';
import { AdminFinanceExpensesCommandService } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-services/admin-finance-expenses-command.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning `PATCH /api/v1/admin/finance/expenses/:id/{approve,reject}`. */
@ApiTags('Admin — Finance Expenses')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/finance/expenses')
export class AdminFinanceExpensesCommandController {
  constructor(private readonly commandService: AdminFinanceExpensesCommandService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/approve')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Expense UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Approve a DRAFT or PENDING expense' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense approved.' })
  async approveExpense(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: AdminExpenseDecisionDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor) throw new ExpensesUnauthenticatedException();
    const result = await this.commandService.decideExpense(actor, id, 'APPROVED', dto ?? {}, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/reject')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Expense UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Reject a DRAFT or PENDING expense' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense rejected.' })
  async rejectExpense(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: AdminExpenseDecisionDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor) throw new ExpensesUnauthenticatedException();
    const result = await this.commandService.decideExpense(actor, id, 'REJECTED', dto ?? {}, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
