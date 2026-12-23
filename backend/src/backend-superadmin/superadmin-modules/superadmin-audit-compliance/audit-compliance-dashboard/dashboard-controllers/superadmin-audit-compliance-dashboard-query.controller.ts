// RESPONSIBILITY: Exposes read-only endpoint GET /api/v1/superadmin/compliance with RAG support (Rules 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ApiSuccess<SuperadminAuditComplianceWire> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminComplianceQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-dto/superadmin-audit-compliance-dashboard-query.dto';
import { SuperadminComplianceUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-exceptions/superadmin-audit-compliance-dashboard.exceptions';
import { mapComplianceOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-mappers/superadmin-audit-compliance-dashboard-rag.mapper';
import { SuperadminAuditComplianceDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-services/superadmin-audit-compliance-dashboard-query.service';

import type { SuperadminAuditComplianceWire } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-types/superadmin-audit-compliance-dashboard.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller matching SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_API 1:1. */
@ApiTags('Superadmin — Audit & Compliance Dashboard')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin')
export class SuperadminAuditComplianceDashboardQueryController {
  constructor(private readonly queryService: SuperadminAuditComplianceDashboardQueryService) {}

  /** Returns compliance readiness summary, regional GST coverage, and document statuses (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SuperadminAuditComplianceWire>(mapComplianceOverviewToRag)
  @Get('compliance')
  @ApiOperation({ summary: 'Get platform audit and tax compliance readiness overview' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Compliance overview loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async getComplianceOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: SuperadminComplianceQueryDto,
  ): Promise<SuperadminAuditComplianceWire> {
    if (!actor) {
      throw new SuperadminComplianceUnauthenticatedException();
    }
    return this.queryService.getComplianceOverview();
  }
}
