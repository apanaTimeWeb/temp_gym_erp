// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/integrations (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> JwtAuthGuard -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminIntegrationUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-exceptions/superadmin-integrations-management.exceptions';
import { mapIntegrationsOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-mappers/superadmin-integrations-management-rag.mapper';
import { SuperadminIntegrationsManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-services/superadmin-integrations-management-query.service';

import type { IntegrationsOverviewPayload } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-types/superadmin-integrations-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving integration health, outbox webhooks, active tenants, and masked keys. */
@ApiTags('Superadmin — Platform Integrations Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/integrations')
export class SuperadminIntegrationsManagementQueryController {
  constructor(private readonly queryService: SuperadminIntegrationsManagementQueryService) {}

  /** Returns active tenants, connection health, real outbox webhooks, and masked developer API keys. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapIntegrationsOverviewToRag)
  @Get()
  @ApiOperation({ summary: 'Get integrations health, webhooks, tenants, and masked API keys' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integrations overview loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<IntegrationsOverviewPayload> {
    if (!actor) throw new SuperadminIntegrationUnauthenticatedException();
    return this.queryService.getOverview();
  }
}
