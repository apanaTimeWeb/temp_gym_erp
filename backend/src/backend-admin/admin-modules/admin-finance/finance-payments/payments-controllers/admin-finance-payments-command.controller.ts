// RESPONSIBILITY: Thin command controller exposing idempotent member payment refund/reversal endpoint (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> RefundService -> ApiSuccess<RefundPaymentResult>.

import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminRecordPaymentDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-create.dto';
import { AdminRefundPaymentDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-refund.dto';
import { PaymentsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions';
import {
  AdminFinancePaymentsRecordService,
  type PaymentRecordOptions,
  type RecordPaymentResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments-record.service';
import {
  AdminFinancePaymentsRefundService,
  type RefundPaymentResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments-refund.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning `POST /api/v1/admin/finance/payments/:paymentId/refund`. */
@ApiTags('Admin — Finance Payments')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/finance/payments')
export class AdminFinancePaymentsCommandController {
  constructor(
    private readonly refundService: AdminFinancePaymentsRefundService,
    private readonly recordService: AdminFinancePaymentsRecordService,
  ) {}

  /** Returns active branch and member options for the Admin Record Payment modal (1:1 ownership). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('options')
  @ApiOperation({ summary: 'List active branch & member options for manual payment recording' })
  async fetchRecordOptions(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<{ success: true; message: string; data: PaymentRecordOptions; requestId: string }> {
    if (!actor) throw new PaymentsUnauthenticatedException();
    return this.recordService.fetchRecordOptions();
  }

  /** Records a settled member payment atomically with balanced double-entry ledger journal. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Record a manual settled member payment with double-entry ledger' })
  async recordPayment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: AdminRecordPaymentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: RecordPaymentResult; requestId: string }> {
    if (!actor) throw new PaymentsUnauthenticatedException();
    const result = await this.recordService.recordPayment(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Refunds or reverses a settled payment atomically with balanced reversing ledger journal. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':paymentId/refund')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Refund or reverse a settled member payment with double-entry reversal' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payment refunded and reversing journal posted.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Payment not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Invalid status or refund exceeds balance.' })
  async refundPayment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Body() dto: AdminRefundPaymentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: RefundPaymentResult; requestId: string }> {
    if (!actor) throw new PaymentsUnauthenticatedException();
    const result = await this.refundService.refundPayment(actor, paymentId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
