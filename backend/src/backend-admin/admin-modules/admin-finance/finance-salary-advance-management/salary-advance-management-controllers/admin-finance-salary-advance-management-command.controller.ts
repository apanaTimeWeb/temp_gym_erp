// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/hr/advances enforcing UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess(data: null).

import { Body, Controller, Get, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CreateSalaryAdvanceDto } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-dto/admin-finance-salary-advance-management-write.dto';
import { SalaryAdvanceUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-exceptions/admin-finance-salary-advance-management.exceptions';
import { AdminFinanceSalaryAdvanceManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-services/admin-finance-salary-advance-management-orchestrator.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /api/v1/admin/hr/advances` (staff/summary belong to Units 4 & 11). */
@ApiTags('Admin — Finance Salary Advances')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr/advances')
export class AdminFinanceSalaryAdvanceManagementCommandController {
  constructor(private readonly orchestrator: AdminFinanceSalaryAdvanceManagementOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Record a disbursed staff salary advance with atomic outbox event (data: null)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Salary advance recorded (data: null).' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active staff member not found for this gym.' })
  async recordAdvance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateSalaryAdvanceDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SalaryAdvanceUnauthenticatedException();
    const result = await this.orchestrator.recordAdvance(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Lists PENDING salary advance requests (e.g., submitted by Trainers — IMP-0061/0064). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('pending')
  @ApiOperation({ summary: 'List pending staff salary advance requests awaiting approval' })
  async listPendingAdvances(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<{
    success: true;
    message: string;
    data: Array<{
      id: string; staffId: string; staffName: string; branchId: string;
      amountMinor: number; currency: string; reason: string | null; status: string; createdAt: string;
    }>;
    requestId: string;
  }> {
    if (!actor) throw new SalaryAdvanceUnauthenticatedException();
    return this.orchestrator.listPendingAdvances();
  }

  /** Approves and disburses a PENDING salary advance atomically with balanced double-entry ledger (IMP-0061/0064). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/approve')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Approve and disburse a pending salary advance with double-entry ledger posting' })
  async approveAdvance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor) throw new SalaryAdvanceUnauthenticatedException();
    const result = await this.orchestrator.decidePendingAdvance(actor, id, 'APPROVE', key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Rejects a PENDING salary advance atomically with audit trail (IMP-0061/0064). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/reject')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Reject a pending salary advance request' })
  async rejectAdvance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor) throw new SalaryAdvanceUnauthenticatedException();
    const result = await this.orchestrator.decidePendingAdvance(actor, id, 'REJECT', key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
