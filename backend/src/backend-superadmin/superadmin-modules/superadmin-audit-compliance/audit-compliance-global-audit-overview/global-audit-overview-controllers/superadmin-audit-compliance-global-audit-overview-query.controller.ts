// RESPONSIBILITY: Exposes read-only paginated endpoint GET /api/v1/superadmin/audit-logs with RAG support (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> QueryService -> ResponseInterceptor ({ data, meta }).

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminGlobalAuditQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-dto/superadmin-audit-compliance-global-audit-overview-query.dto';
import { SuperadminGlobalAuditUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-exceptions/superadmin-audit-compliance-global-audit-overview.exceptions';
import { mapGlobalAuditToRag } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-mappers/superadmin-audit-compliance-global-audit-overview-rag.mapper';
import { SuperadminAuditComplianceGlobalAuditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-services/superadmin-audit-compliance-global-audit-overview-query.service';

import type {
  GlobalAuditListMetaWire,
  GlobalAuditLogWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-types/superadmin-audit-compliance-global-audit-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning GET /api/v1/superadmin/audit-logs (EXPORT routes to Unit 01 owner POST /api/v1/superadmin/export-data). */
@ApiTags('Superadmin — Global Audit Logs')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin')
export class SuperadminAuditComplianceGlobalAuditOverviewQueryController {
  constructor(
    private readonly queryService: SuperadminAuditComplianceGlobalAuditOverviewQueryService,
  ) {}

  /** Returns paginated immutable platform audit logs (supports ?format=rag without IP/email PII). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<GlobalAuditLogWire[]>(mapGlobalAuditToRag)
  @Get('audit-logs')
  @ApiOperation({
    summary: 'List paginated immutable platform audit logs with search, severity, and actorType',
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Global audit logs loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listGlobalAuditLogs(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminGlobalAuditQueryDto,
  ): Promise<{ data: GlobalAuditLogWire[]; meta: GlobalAuditListMetaWire; message: string }> {
    if (!actor) {
      throw new SuperadminGlobalAuditUnauthenticatedException();
    }
    return this.queryService.listGlobalAuditLogs(query);
  }
}
