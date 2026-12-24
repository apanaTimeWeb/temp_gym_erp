// RESPONSIBILITY: Thin read-only HTTP controller for /api/v1/admin/payouts* with static routes before :id and RAG projections (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminPayoutsKpisQueryDto,
  AdminPayoutsListQueryDto,
  AdminPayoutsPnlQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-dto/admin-finance-payouts-management-query.dto';
import {
  PayoutResponseDto,
  PayoutsKpiResponseDto,
  PnLEntryResponseDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-dto/admin-finance-payouts-management-response.dto';
import { PayoutsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-exceptions/admin-finance-payouts-management.exceptions';
import {
  mapPayoutDetailToRag,
  mapPayoutKpisToRag,
  mapPayoutsListToRag,
  mapPnlToRag,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-mappers/admin-finance-payouts-management-rag.mapper';
import { AdminFinancePayoutsManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-services/admin-finance-payouts-management-query.service';

import type {
  PayoutDetailResult,
  PayoutsKpiResult,
  PayoutsKpiWire,
  PayoutsListResult,
  PayoutsPnlResult,
  PayoutWire,
  PnLEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning strictly `/api/v1/admin/payouts*`. */
@ApiTags('Admin — Finance Payouts & P&L')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/payouts')
export class AdminFinancePayoutsManagementQueryController {
  constructor(private readonly queryService: AdminFinancePayoutsManagementQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PayoutWire[]>(mapPayoutsListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated branch payouts with exact BIGINT components' })
  @ApiResponse({ status: HttpStatus.OK, type: [PayoutResponseDto] })
  async fetchPayouts(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminPayoutsListQueryDto,
  ): Promise<PayoutsListResult> {
    if (!actor) throw new PayoutsUnauthenticatedException();
    return this.queryService.fetchPayouts(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PnLEntryWire[]>(mapPnlToRag)
  @Get('pnl')
  @ApiOperation({ summary: 'Compute real per-branch monthly P&L from payments, payrolls, and APPROVED expenses' })
  @ApiResponse({ status: HttpStatus.OK, type: [PnLEntryResponseDto] })
  async fetchPnL(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminPayoutsPnlQueryDto,
  ): Promise<PayoutsPnlResult> {
    if (!actor) throw new PayoutsUnauthenticatedException();
    return this.queryService.fetchPnL(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PayoutsKpiWire>(mapPayoutKpisToRag)
  @Get('kpis')
  @ApiOperation({ summary: 'Aggregate payout KPI rollups per currency' })
  @ApiResponse({ status: HttpStatus.OK, type: PayoutsKpiResponseDto })
  async fetchKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminPayoutsKpisQueryDto,
  ): Promise<PayoutsKpiResult> {
    if (!actor) throw new PayoutsUnauthenticatedException();
    return this.queryService.fetchKpis(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PayoutWire>(mapPayoutDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Payout UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Fetch single branch payout record by UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: PayoutResponseDto })
  async fetchPayoutById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
  ): Promise<PayoutDetailResult> {
    if (!actor) throw new PayoutsUnauthenticatedException();
    return this.queryService.fetchPayoutById(id);
  }
}
