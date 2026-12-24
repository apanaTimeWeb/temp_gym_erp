// RESPONSIBILITY: Thin read-only HTTP controller for GET /api/v1/admin/sales/{overview,referral-sources} with RAG projections (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SalesOverviewQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-dto/admin-sales-overview-query.dto';
import {
  ReferralDataPointResponseDto,
  SalesOverviewDataResponseDto,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-dto/admin-sales-overview-response.dto';
import { SalesOverviewUnauthenticatedException } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-exceptions/admin-sales-overview.exceptions';
import {
  mapReferralSourcesToRag,
  mapSalesOverviewToRag,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-mappers/admin-sales-overview-rag.mapper';
import { AdminSalesOverviewQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-services/admin-sales-overview-query.service';

import type {
  ReferralDataPoint,
  SalesOverviewData,
  SalesOverviewResult,
  SalesReferralsResult,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-types/admin-sales-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning strictly `GET /api/v1/admin/sales/{overview,referral-sources}`. */
@ApiTags('Admin — Sales Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/sales')
export class AdminSalesOverviewQueryController {
  constructor(private readonly queryService: AdminSalesOverviewQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SalesOverviewData>(mapSalesOverviewToRag)
  @Get('overview')
  @ApiOperation({ summary: 'Fetch settled payment revenue and new-member series in tenant timezone' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesOverviewDataResponseDto })
  async fetchOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesOverviewQueryDto,
  ): Promise<SalesOverviewResult> {
    if (!actor) throw new SalesOverviewUnauthenticatedException();
    return this.queryService.fetchOverview(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ReferralDataPoint[]>(mapReferralSourcesToRag)
  @Get('referral-sources')
  @ApiOperation({ summary: 'Fetch settled payment revenue attributed by referral source and currency' })
  @ApiResponse({ status: HttpStatus.OK, type: [ReferralDataPointResponseDto] })
  async fetchReferralSources(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesOverviewQueryDto,
  ): Promise<SalesReferralsResult> {
    if (!actor) throw new SalesOverviewUnauthenticatedException();
    return this.queryService.fetchReferralSources(query);
  }
}
