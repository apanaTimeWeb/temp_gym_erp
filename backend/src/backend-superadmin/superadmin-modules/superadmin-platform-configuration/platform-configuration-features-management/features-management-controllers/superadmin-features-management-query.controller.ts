// RESPONSIBILITY: CQRS read controller for /api/v1/superadmin/features (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> JwtAuthGuard -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminFeatureUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';
import { mapFeaturesOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-mappers/superadmin-features-management-rag.mapper';
import { SuperadminFeaturesManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-query.service';

import type {
  FeatureHistoryEntryWire,
  FeaturesOverviewPayload,
  FeatureTenantOptionWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-types/superadmin-features-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving global feature flags overview, canary tenant options, and flag history. */
@ApiTags('Superadmin — Platform Features Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/features')
export class SuperadminFeaturesManagementQueryController {
  constructor(private readonly queryService: SuperadminFeaturesManagementQueryService) {}

  /** Returns global feature flags with canary overrides plus read-only release notes projection. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapFeaturesOverviewToRag)
  @Get()
  @ApiOperation({ summary: 'List feature flags with canary gyms and release-notes projection' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Features overview loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<FeaturesOverviewPayload> {
    if (!actor) throw new SuperadminFeatureUnauthenticatedException();
    return this.queryService.getOverview();
  }

  /** Static route returning active gym options for canary rollout selector (zero owner PII). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('tenants')
  @ApiOperation({ summary: 'List active gyms for feature-flag canary rollout selection' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant options loaded.' })
  async listTenants(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<FeatureTenantOptionWire[]> {
    if (!actor) throw new SuperadminFeatureUnauthenticatedException();
    return this.queryService.listTenants();
  }

  /** Returns audit change history for a single global feature flag (no emails or raw JSON secrets). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('flags/:id/history')
  @ApiOperation({ summary: 'Get change audit history for one feature flag' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Flag history loaded.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Feature flag not found.' })
  async getFlagHistory(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FeatureHistoryEntryWire[]> {
    if (!actor) throw new SuperadminFeatureUnauthenticatedException();
    return this.queryService.getFlagHistory(id);
  }
}
