// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/hr/performance (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { HrPerformanceResponseDto } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-dto/admin-hr-performance-analytics-response.dto';
import { HrPerformanceQueryDto } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-dto/admin-hr-performance-analytics.dto';
import { HrPerfUnauthenticatedException } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-exceptions/admin-hr-performance-analytics.exceptions';
import { formatHrPerformanceAsRag } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-mappers/admin-hr-performance-analytics-rag.mapper';
import { AdminHrPerformanceAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-services/admin-hr-performance-analytics-query.service';

import type { HrPerfResult } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning strictly `GET /api/v1/admin/hr/performance`. */
@ApiTags('Admin — HR Performance Analytics')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr/performance')
export class AdminHrPerformanceAnalyticsQueryController {
  constructor(private readonly queryService: AdminHrPerformanceAnalyticsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<HrPerfResult | string>((payload) =>
    typeof payload === 'string'
      ? payload
      : formatHrPerformanceAsRag(payload.data),
  )
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch staff performance analytics from coaching sessions, PT assignments, and staff attendance (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: HrPerformanceResponseDto })
  async fetchStaffPerformance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: HrPerformanceQueryDto,
  ): Promise<HrPerfResult | string> {
    if (!actor) throw new HrPerfUnauthenticatedException();
    return this.queryService.fetchStaffPerformance(query);
  }
}
