// RESPONSIBILITY: Thin read-only HTTP controller owning GET /api/v1/manager/finance/{payments,payments/member/:memberId,summary,export} (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { MANAGER_FINANCE_MESSAGES } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';
import {
  FinanceExportQueryDto,
  FinanceFormatQueryDto,
  FinancePaymentsQueryDto,
  FinanceSummaryQueryDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-dto/manager-finance-payments-and-summary-query.dto';
import {
  FinanceExportResponseDto,
  FinancePaymentResponseDto,
  FinancePaymentsListResponseDto,
  FinanceSummaryResponseDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-dto/manager-finance-payments-and-summary-response.dto';
import { ManagerFinanceUnauthenticatedException } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-exceptions/manager-finance-payments-and-summary.exceptions';
import {
  mapFinancePaymentsListToRag,
  mapFinanceSummaryToRag,
  mapMemberPaymentsToRag,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-mappers/manager-finance-payments-and-summary-rag.mapper';
import { ManagerFinancePaymentsAndSummaryQueryService } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-services/manager-finance-payments-and-summary-query.service';

import type {
  FinancePaymentWireData,
  FinancePaymentsListResult,
  FinanceSummaryWireData,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller for branch payments ledger, summary analytics, and CSV export. */
@ApiTags('Manager — Finance & Payments')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/finance')
export class ManagerFinancePaymentsAndSummaryQueryController {
  constructor(private readonly queryService: ManagerFinancePaymentsAndSummaryQueryService) {}

  /** Lists paginated branch payments (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ payments: FinancePaymentWireData[]; total: number }>(mapFinancePaymentsListToRag)
  @Get('payments')
  @ApiOperation({ summary: 'List branch payments with filtering and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: FinancePaymentsListResponseDto })
  async fetchPayments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: FinancePaymentsQueryDto,
  ): Promise<FinancePaymentsListResult & { message: string }> {
    if (!actor) throw new ManagerFinanceUnauthenticatedException();
    const res = await this.queryService.listPayments(query);
    return { ...res, message: MANAGER_FINANCE_MESSAGES.PAYMENTS_FETCHED };
  }

  /** Lists payments for a specific member UUID (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<FinancePaymentWireData[]>(mapMemberPaymentsToRag)
  @Get('payments/member/:memberId')
  @ApiOperation({ summary: 'List branch payments for a specific member UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: [FinancePaymentResponseDto] })
  async fetchPaymentsByMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Query() _query: FinanceFormatQueryDto,
  ): Promise<FinancePaymentWireData[]> {
    if (!actor) throw new ManagerFinanceUnauthenticatedException();
    return this.queryService.getPaymentsByMember(memberId);
  }

  /** Computes Rule 118 net revenue summary, breakdown, 6-month series & overdue accounts (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<FinanceSummaryWireData>(mapFinanceSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Fetch Rule 118 branch finance summary' })
  @ApiResponse({ status: HttpStatus.OK, type: FinanceSummaryResponseDto })
  async fetchSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: FinanceSummaryQueryDto,
  ): Promise<FinanceSummaryWireData> {
    if (!actor) throw new ManagerFinanceUnauthenticatedException();
    return this.queryService.getFinanceSummary(query);
  }

  /** Returns formula-safe CSV data URL or honest 501 for unconfigured PDF export. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('export')
  @ApiOperation({ summary: 'Export branch payments (csv implemented; pdf returns 501)' })
  @ApiResponse({ status: HttpStatus.OK, type: FinanceExportResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_IMPLEMENTED, description: 'PDF export renderer unavailable.' })
  async exportPayments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: FinanceExportQueryDto,
  ): Promise<{ url: string }> {
    if (!actor) throw new ManagerFinanceUnauthenticatedException();
    return this.queryService.exportPayments(query);
  }
}
