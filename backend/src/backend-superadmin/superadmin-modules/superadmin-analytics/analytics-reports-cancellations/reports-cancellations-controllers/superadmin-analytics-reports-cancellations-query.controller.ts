// RESPONSIBILITY: Exposes read-only endpoint GET /api/v1/superadmin/reports/cancellations with RAG support (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ApiSuccess<CancellationsRecordWire[]> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminCancellationsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-dto/superadmin-analytics-reports-cancellations-query.dto';
import { SuperadminCancellationsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-exceptions/superadmin-analytics-reports-cancellations.exceptions';
import { mapCancellationsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-mappers/superadmin-analytics-reports-cancellations-rag.mapper';
import { SuperadminAnalyticsReportsCancellationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-services/superadmin-analytics-reports-cancellations-query.service';

import type { CancellationsRecordWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-types/superadmin-analytics-reports-cancellations.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller matching SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API 1:1. */
@ApiTags('Superadmin — Cancellations Report')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/reports')
export class SuperadminAnalyticsReportsCancellationsQueryController {
  constructor(private readonly queryService: SuperadminAnalyticsReportsCancellationsQueryService) {}

  /** Returns filtered cancelled tenant subscriptions for churn analysis (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<CancellationsRecordWire[]>(mapCancellationsToRag)
  @Get('cancellations')
  @ApiOperation({ summary: 'List cancelled gym subscriptions with search, plan, and date filters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Cancellation report loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid date range or filter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listCancellations(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminCancellationsQueryDto,
  ): Promise<CancellationsRecordWire[]> {
    if (!actor) {
      throw new SuperadminCancellationsUnauthenticatedException();
    }
    return this.queryService.listCancellations(query);
  }
}
