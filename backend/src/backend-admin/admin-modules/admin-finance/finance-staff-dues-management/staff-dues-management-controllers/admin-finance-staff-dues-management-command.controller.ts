// RESPONSIBILITY: Thin command controller for POST /api/v1/admin/hr/dues/pay enforcing UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess(data: null).

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { PayStaffDueDto } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-dto/admin-finance-staff-dues-management-write.dto';
import { StaffDuesUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-exceptions/admin-finance-staff-dues-management.exceptions';
import { AdminFinanceStaffDuesManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-services/admin-finance-staff-dues-management-orchestrator.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /api/v1/admin/hr/dues/pay` (staff/summary belong to Units 4 & 11). */
@ApiTags('Admin — Finance Staff Dues')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr/dues')
export class AdminFinanceStaffDuesManagementCommandController {
  constructor(private readonly orchestrator: AdminFinanceStaffDuesManagementOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('pay')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Settle open staff dues FIFO under FOR UPDATE locks (data: null)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff due payment recorded (data: null).' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid input or amount exceeds outstanding due.' })
  async payDue(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: PayStaffDueDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new StaffDuesUnauthenticatedException();
    const result = await this.orchestrator.payDue(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
