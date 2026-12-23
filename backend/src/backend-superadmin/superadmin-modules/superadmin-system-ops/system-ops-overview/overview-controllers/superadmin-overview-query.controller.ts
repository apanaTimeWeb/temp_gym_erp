// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/system-ops/summary (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminOverviewSummaryQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-dto/superadmin-overview.dto';
import { SuperadminOverviewUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-exceptions/superadmin-overview.exceptions';
import { mapOverviewSummaryToRag } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-mappers/superadmin-overview-rag.mapper';
import { SuperadminOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-services/superadmin-overview-query.service';

import type { SystemOpsSummaryWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-types/superadmin-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller returning live System Operations dashboard summary metrics. */
@ApiTags('Superadmin — System Ops Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops')
export class SuperadminOverviewQueryController {
  constructor(private readonly queryService: SuperadminOverviewQueryService) {}

  /** Returns live aggregated health statuses for infrastructure, jobs, backups, and migrations. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapOverviewSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Get System Operations dashboard health summary' })
  @ApiResponse({ status: HttpStatus.OK, description: 'System Ops summary loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query?: SuperadminOverviewSummaryQueryDto,
  ): Promise<SystemOpsSummaryWire> {
    if (!actor) throw new SuperadminOverviewUnauthenticatedException();
    return this.queryService.getSummary();
  }
}
