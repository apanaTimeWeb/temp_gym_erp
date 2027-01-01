// RESPONSIBILITY: Thin command HTTP controller owning all 6 idempotent payroll & staff ledger mutations (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T>.

import { Body, Controller, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  LedgerAdvanceResponseDto,
  LedgerPayDueResponseDto,
  PayrollRecordResponseDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-dto/manager-payroll-and-ledger-response.dto';
import {
  CreatePayrollDto,
  GeneratePayrollsDto,
  RecordStaffLedgerPaymentDto,
  UpdatePayrollDto,
  UpdatePayrollStatusDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-dto/manager-payroll-and-ledger-write.dto';
import { PayrollUnauthenticatedException } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-exceptions/manager-payroll-and-ledger.exceptions';
import { ManagerPayrollAndLedgerOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-orchestrator.service';

import type { PayrollWire } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 6 financial mutations. */
@ApiTags('Manager — Payroll & Ledger')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/hr')
export class ManagerPayrollAndLedgerCommandController {
  constructor(private readonly orchestrator: ManagerPayrollAndLedgerOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('payrolls/generate')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Generate monthly payrolls for active branch staff' })
  async generatePayrolls(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: GeneratePayrollsDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { payrolls: PayrollWire[] }; requestId: string }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    const result = await this.orchestrator.generatePayrolls(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('payrolls')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a single payroll record' })
  @ApiResponse({ status: HttpStatus.CREATED, type: PayrollRecordResponseDto })
  async createPayroll(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreatePayrollDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PayrollWire; requestId: string }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    const result = await this.orchestrator.createPayroll(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('payrolls/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update a payroll record' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollRecordResponseDto })
  async updatePayroll(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdatePayrollDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PayrollWire; requestId: string }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    const result = await this.orchestrator.updatePayroll(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('payrolls/:id/status')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update payroll payment status' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollRecordResponseDto })
  async updatePayrollStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdatePayrollStatusDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PayrollWire; requestId: string }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    const result = await this.orchestrator.updatePayrollStatus(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('ledger/advance')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Disburse a staff salary advance' })
  @ApiResponse({ status: HttpStatus.CREATED, type: LedgerAdvanceResponseDto })
  async giveAdvance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: RecordStaffLedgerPaymentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { advanceAmount: number }; requestId: string }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    const result = await this.orchestrator.giveAdvance(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('ledger/paydue')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Settle outstanding staff payroll dues (FIFO)' })
  @ApiResponse({ status: HttpStatus.OK, type: LedgerPayDueResponseDto })
  async payDue(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: RecordStaffLedgerPaymentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { paidAmount: number }; requestId: string }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    const result = await this.orchestrator.payDue(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
