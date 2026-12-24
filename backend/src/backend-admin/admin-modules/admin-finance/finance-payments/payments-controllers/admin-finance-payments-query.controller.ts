// RESPONSIBILITY: Thin read-only HTTP controller for /api/v1/admin/finance/payments* with PII-masked RAG projections (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminMemberPaymentsQueryDto,
  AdminPaymentsListQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-query.dto';
import { PaymentsListDataResponseDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-response.dto';
import { PaymentsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions';
import { mapPaymentsToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper';
import { AdminFinancePaymentsQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments-query.service';

import type {
  PaymentsListData,
  PaymentsListResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning strictly `/api/v1/admin/finance/payments*` (summary belongs to `finance-summary`). */
@ApiTags('Admin — Finance Payments')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/finance/payments')
export class AdminFinancePaymentsQueryController {
  constructor(private readonly queryService: AdminFinancePaymentsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PaymentsListData>(mapPaymentsToRag)
  @Get('fetchPayments')
  @ApiOperation({ summary: 'List paginated gym payments with masked member PII and refund traceability' })
  @ApiResponse({ status: HttpStatus.OK, type: PaymentsListDataResponseDto })
  async fetchPayments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminPaymentsListQueryDto,
  ): Promise<PaymentsListResult> {
    if (!actor) throw new PaymentsUnauthenticatedException();
    return this.queryService.fetchPayments(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PaymentsListData>(mapPaymentsToRag)
  @Get('member/:memberId')
  @ApiParam({ name: 'memberId', description: 'Member UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'List paginated payments for one gym member' })
  @ApiResponse({ status: HttpStatus.OK, type: PaymentsListDataResponseDto })
  async fetchPaymentsByMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('memberId') memberId: string,
    @Query() query: AdminMemberPaymentsQueryDto,
  ): Promise<PaymentsListResult> {
    if (!actor) throw new PaymentsUnauthenticatedException();
    return this.queryService.fetchPaymentsByMember(memberId, query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PaymentsListData>(mapPaymentsToRag)
  @Get()
  @ApiOperation({ summary: 'Root alias for paginated gym payments list' })
  @ApiResponse({ status: HttpStatus.OK, type: PaymentsListDataResponseDto })
  async fetchPaymentsRoot(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminPaymentsListQueryDto,
  ): Promise<PaymentsListResult> {
    if (!actor) throw new PaymentsUnauthenticatedException();
    return this.queryService.fetchPayments(query);
  }
}
