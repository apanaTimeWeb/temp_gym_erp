// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/reports/cross-domain/overview (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CrossDomainOverviewResponseDto } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-dto/admin-reports-cross-domain-overview-response.dto';
import { CrossDomainOverviewQueryDto } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-dto/admin-reports-cross-domain-overview.dto';
import { CrossDomainUnauthenticatedException } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-exceptions/admin-reports-cross-domain-overview.exceptions';
import { formatCrossDomainOverviewAsRag } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-mappers/admin-reports-cross-domain-overview-rag.mapper';
import { AdminReportsCrossDomainOverviewQueryService } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-services/admin-reports-cross-domain-overview-query.service';

import type { CrossDomainOverviewResult } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-types/admin-reports-cross-domain-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning strictly `GET /api/v1/admin/reports/cross-domain/overview`. */
@ApiTags('Admin — Reports Cross-Domain Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/reports/cross-domain')
export class AdminReportsCrossDomainOverviewQueryController {
  constructor(private readonly queryService: AdminReportsCrossDomainOverviewQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CrossDomainOverviewResult | string>((payload) =>
    typeof payload === 'string'
      ? payload
      : formatCrossDomainOverviewAsRag(payload.data),
  )
  @Get('overview')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch cross-domain executive summary, multi-month trends, and branch benchmarks (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: CrossDomainOverviewResponseDto })
  async fetchOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: CrossDomainOverviewQueryDto,
  ): Promise<CrossDomainOverviewResult | string> {
    if (!actor) throw new CrossDomainUnauthenticatedException();
    return this.queryService.fetchOverview(query);
  }
}
