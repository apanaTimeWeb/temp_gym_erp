// RESPONSIBILITY: Thin command controller for Admin payout settle (PAID) and reject (FAILED) enforcing UUIDv4 Idempotency-Key (Rules 12, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> CommandService -> ApiSuccess.

import { Body, Controller, Headers, HttpStatus, Param, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminRejectPayoutDto,
  AdminSettlePayoutDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-dto/admin-finance-payouts-management-decision.dto';
import { PayoutsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-exceptions/admin-finance-payouts-management.exceptions';
import { AdminFinancePayoutsManagementCommandService } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-services/admin-finance-payouts-management-command.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning `PATCH /api/v1/admin/payouts/:id/{settle,reject}`. */
@ApiTags('Admin — Finance Payouts & P&L')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/payouts')
export class AdminFinancePayoutsManagementCommandController {
  constructor(private readonly commandService: AdminFinancePayoutsManagementCommandService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/settle')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Payout UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Settle a PENDING or PROCESSING payout (marks PAID)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payout settled.' })
  async settlePayout(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: AdminSettlePayoutDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor) throw new PayoutsUnauthenticatedException();
    const result = await this.commandService.settlePayout(actor, id, dto?.referenceCode, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/reject')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Payout UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Reject a PENDING or PROCESSING payout (marks FAILED)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payout rejected.' })
  async rejectPayout(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: AdminRejectPayoutDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor) throw new PayoutsUnauthenticatedException();
    const result = await this.commandService.rejectPayout(actor, id, dto?.reason, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
