// RESPONSIBILITY: Preserves POST /api/v1/manager/reports/export failing closed 409 CONTRACT_CONFLICT (Rules 2, 20, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> @Idempotent() -> CommandController -> 409 ReportsOverviewExportConflictException.

import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CreateManagerReportExportDto } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-dto/manager-reports-overview-write.dto';
import {
  ReportsOverviewExportConflictException,
  ReportsOverviewUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-exceptions/manager-reports-overview.exceptions';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Fail-closed command controller preserving export route pending RBAC/export-policy decision (FE §19). */
@ApiTags('Manager — Reports Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/reports')
export class ManagerReportsOverviewCommandController {
  /** Rejects manager report export honestly until platform export policy approves MANAGER scope. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CONFLICT)
  @Post('export')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Request async report export (blocked — CONTRACT_CONFLICT)' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'CONTRACT_CONFLICT pending policy approval.' })
  requestExport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() _dto: CreateManagerReportExportDto,
  ): never {
    if (!actor) throw new ReportsOverviewUnauthenticatedException();
    throw new ReportsOverviewExportConflictException();
  }
}
