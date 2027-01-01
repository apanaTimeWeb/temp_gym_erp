// RESPONSIBILITY: Preserves legacy POST /api/v1/manager/finance/payments route failing closed with 409 CONTRACT_CONFLICT (Rules 2, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> @Idempotent() -> CommandController -> 409 ManagerFinancePaymentCollectionConflictException.

import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CreateLegacyManagerPaymentDto } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-dto/manager-finance-payments-and-summary-write.dto';
import {
  ManagerFinancePaymentCollectionConflictException,
  ManagerFinanceUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-exceptions/manager-finance-payments-and-summary.exceptions';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/**
 * Fail-closed command controller preserving the legacy route from FE url_config.ts
 * without violating forbidden.md or bypassing double-entry ledger ownership.
 */
@ApiTags('Manager — Finance & Payments')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/finance')
export class ManagerFinancePaymentsAndSummaryCommandController {
  /** Rejects payment collection honestly pending owner resolution of CONTRACT_CONFLICT. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CONFLICT)
  @Post('payments')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Legacy payment collection route (blocked — CONTRACT_CONFLICT)' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'CONTRACT_CONFLICT pending owner approval.' })
  createPayment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() _dto: CreateLegacyManagerPaymentDto,
  ): never {
    if (!actor) throw new ManagerFinanceUnauthenticatedException();
    throw new ManagerFinancePaymentCollectionConflictException();
  }
}
