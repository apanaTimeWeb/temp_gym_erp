// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/hr/advances enforcing UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess(data: null).

import { Body, Controller, Headers, HttpStatus, Post, Res } from '@nestjs/common';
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
}
