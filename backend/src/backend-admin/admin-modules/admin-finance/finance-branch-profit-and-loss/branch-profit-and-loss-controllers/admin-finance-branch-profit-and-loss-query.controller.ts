// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/finance/branch-pnl (Gate 7 HttpStatus enum, Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { BranchPnlRecordResponseDto } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-dto/admin-finance-branch-profit-and-loss-response.dto';
import { BranchPnlQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-dto/admin-finance-branch-profit-and-loss.dto';
import { BranchPnlUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-exceptions/admin-finance-branch-profit-and-loss.exceptions';
import { AdminFinanceBranchProfitAndLossQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-services/admin-finance-branch-profit-and-loss-query.service';

import type { BranchPnlListResult } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-types/admin-finance-branch-profit-and-loss.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/finance/branch-pnl`. */
@ApiTags('Admin — Finance Branch P&L')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/finance/branch-pnl')
export class AdminFinanceBranchProfitAndLossQueryController {
  constructor(private readonly queryService: AdminFinanceBranchProfitAndLossQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch per-branch Profit & Loss report with Rule 118 parity (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: [BranchPnlRecordResponseDto] })
  async fetchBranchPnl(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: BranchPnlQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BranchPnlListResult | string> {
    if (!actor) throw new BranchPnlUnauthenticatedException();
    const result = await this.queryService.fetchBranchPnl(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
