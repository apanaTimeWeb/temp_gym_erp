// RESPONSIBILITY: Thin read-only HTTP controller owning all 4 GET /api/v1/manager/sales/* routes with RAG support (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  SalesAllMembershipsQueryDto,
  SalesDateRangeQueryDto,
  SalesMembershipReportQueryDto,
  SalesPendingPaymentsQueryDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-dto/manager-sales-overview-query.dto';
import {
  SalesAllMembershipsResponseDto,
  SalesMembershipReportResponseDto,
  SalesOverviewResponseDto,
  SalesPendingPaymentsResponseDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-dto/manager-sales-overview-response.dto';
import { SalesOverviewUnauthenticatedException } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-exceptions/manager-sales-overview.exceptions';
import {
  mapAllMembershipsToRag,
  mapMembershipReportToRag,
  mapPendingPaymentsToRag,
  mapSalesOverviewToRag,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-mappers/manager-sales-overview-rag.mapper';
import { ManagerSalesOverviewQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-services/manager-sales-overview-query.service';

import type {
  SalesAllMembershipsWireData,
  SalesMembershipReportWireData,
  SalesOverviewWireData,
  SalesPaginatedResult,
  SalesPendingPaymentsWireData,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-types/manager-sales-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning /api/v1/manager/sales/{overview,membership-report,pending-payments,all-memberships}. */
@ApiTags('Manager — Sales Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/sales')
export class ManagerSalesOverviewQueryController {
  constructor(private readonly queryService: ManagerSalesOverviewQueryService) {}

  /** Monthly net settled revenue, PAID store revenue, and new member counts (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SalesOverviewWireData>(mapSalesOverviewToRag)
  @Get('overview')
  @ApiOperation({ summary: 'Fetch monthly sales revenue overview' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesOverviewResponseDto })
  async fetchOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesDateRangeQueryDto,
  ): Promise<SalesOverviewWireData> {
    if (!actor) throw new SalesOverviewUnauthenticatedException();
    return this.queryService.getOverview(query);
  }

  /** Per-plan membership receivables, received, remaining, and refunds (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SalesMembershipReportWireData>(mapMembershipReportToRag)
  @Get('membership-report')
  @ApiOperation({ summary: 'Fetch membership plan sales report' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesMembershipReportResponseDto })
  async fetchMembershipReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesMembershipReportQueryDto,
  ): Promise<SalesPaginatedResult<SalesMembershipReportWireData>> {
    if (!actor) throw new SalesOverviewUnauthenticatedException();
    return this.queryService.getMembershipReport(query);
  }

  /** Members with pending dues (`total` = monetary sum per FE §19, `totalCount` = row count; `?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SalesPendingPaymentsWireData>(mapPendingPaymentsToRag)
  @Get('pending-payments')
  @ApiOperation({ summary: 'Fetch members with pending payments' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesPendingPaymentsResponseDto })
  async fetchPendingPayments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesPendingPaymentsQueryDto,
  ): Promise<SalesPaginatedResult<SalesPendingPaymentsWireData>> {
    if (!actor) throw new SalesOverviewUnauthenticatedException();
    return this.queryService.getPendingPayments(query);
  }

  /** All memberships directory snapshots with filter, optional date range, and pagination (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SalesAllMembershipsWireData>(mapAllMembershipsToRag)
  @Get('all-memberships')
  @ApiOperation({ summary: 'Fetch all memberships sales directory' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesAllMembershipsResponseDto })
  async fetchAllMemberships(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesAllMembershipsQueryDto,
  ): Promise<SalesPaginatedResult<SalesAllMembershipsWireData>> {
    if (!actor) throw new SalesOverviewUnauthenticatedException();
    return this.queryService.getAllMemberships(query);
  }
}
