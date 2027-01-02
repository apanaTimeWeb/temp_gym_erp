// RESPONSIBILITY: Thin command controller for POST/PATCH /api/v1/admin/hr/payrolls enforcing UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess (idempotent, audited, outbox).

import { Body, Controller, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { PayrollResponseDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-response.dto';
import {
  CreatePayrollDto,
  ReversePayrollDto,
  UpdatePayrollDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-write.dto';
import { PayrollUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-exceptions/admin-finance-payroll-management.exceptions';
import { AdminFinancePayrollManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-orchestrator.service';

import type { PayrollWire } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /admin/hr/payrolls` and `PATCH /admin/hr/payrolls/:id`. */
@ApiTags('Admin — Finance Payroll Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr/payrolls')
export class AdminFinancePayrollManagementCommandController {
  constructor(private readonly orchestrator: AdminFinancePayrollManagementOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create monthly payroll run with atomic outbox event' })
  @ApiResponse({ status: HttpStatus.CREATED, type: PayrollResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate (staffId, month) or idempotency mismatch.' })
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
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Payroll UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Update payroll run (monotonic paidMinor; reversal required to decrease)' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollResponseDto })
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
  @Post(':id/reverse')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Payroll UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Reverse full or partial payroll disbursement with balanced reversing journal' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Reversal invalid or exceeds paid amount.' })
  async reversePayroll(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: ReversePayrollDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PayrollWire; requestId: string }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    const result = await this.orchestrator.reversePayroll(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
