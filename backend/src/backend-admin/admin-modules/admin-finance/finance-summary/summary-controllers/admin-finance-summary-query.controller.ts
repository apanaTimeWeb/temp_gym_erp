// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/finance/summary (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { FinanceSummaryResponseDto } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-dto/admin-finance-summary-response.dto';
import { FinanceSummaryQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-dto/admin-finance-summary.dto';
import { FinanceSummaryUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-exceptions/admin-finance-summary.exceptions';
import { AdminFinanceSummaryQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-services/admin-finance-summary-query.service';

import type { FinanceSummaryResult } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/finance/summary`. */
@ApiTags('Admin — Finance Summary')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/finance/summary')
export class AdminFinanceSummaryQueryController {
  constructor(private readonly queryService: AdminFinanceSummaryQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch finance summary KPIs, 6-enum per-method breakdown, and time series (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: FinanceSummaryResponseDto })
  async fetchSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: FinanceSummaryQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<FinanceSummaryResult | string> {
    if (!actor) throw new FinanceSummaryUnauthenticatedException();
    const result = await this.queryService.fetchSummary(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
