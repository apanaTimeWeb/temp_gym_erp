// RESPONSIBILITY: Exposes read-only GET /api/v1/superadmin/usage-meters matching FE url_config.ts 1:1 (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ResponseInterceptor.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminUsageMetersListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-dto/superadmin-billing-usage-meters-list-query.dto';
import { SuperadminUsageMeterUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-exceptions/superadmin-billing-usage-meters-dashboard.exceptions';
import { mapUsageMetersToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-mappers/superadmin-billing-usage-meters-dashboard-rag.mapper';
import { SuperadminBillingUsageMetersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-services/superadmin-billing-usage-meters-query.service';

import type { UsageMeterWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/superadmin/usage-meters. */
@ApiTags('Superadmin — Billing Usage Meters')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/usage-meters')
export class SuperadminBillingUsageMetersQueryController {
  constructor(private readonly queryService: SuperadminBillingUsageMetersQueryService) {}

  /** Returns aggregated tenant usage meters for the selected date range (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<UsageMeterWireItem[]>(mapUsageMetersToRag)
  @Get()
  @ApiOperation({ summary: 'List aggregated tenant usage meters within a date range' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Usage meters loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listUsageMeters(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminUsageMetersListQueryDto,
  ): Promise<{ data: UsageMeterWireItem[]; meta: PaginationMeta; message: string }> {
    if (!actor) throw new SuperadminUsageMeterUnauthenticatedException();
    return this.queryService.listUsageMeters(query);
  }
}
