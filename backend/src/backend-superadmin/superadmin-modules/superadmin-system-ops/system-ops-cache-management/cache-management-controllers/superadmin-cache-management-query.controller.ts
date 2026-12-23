// RESPONSIBILITY: CQRS read controller for GET /infrastructure/redis and /tenants (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminCacheUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-exceptions/superadmin-cache-management.exceptions';
import {
  mapCacheTenantsToRag,
  mapRedisTelemetryToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-mappers/superadmin-cache-management-rag.mapper';
import { SuperadminCacheManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-query.service';

import type {
  CacheTenantWire,
  RedisTelemetryWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-types/superadmin-cache-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving Redis telemetry and active cache-flush tenant options. */
@ApiTags('Superadmin — System Ops Cache Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/infrastructure')
export class SuperadminCacheManagementQueryController {
  constructor(private readonly queryService: SuperadminCacheManagementQueryService) {}

  /** Returns live Redis INFO telemetry or truthful DISCONNECTED zeros when offline. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapRedisTelemetryToRag)
  @Get('redis')
  @ApiOperation({ summary: 'Get live Redis cache telemetry' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Redis telemetry loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getRedisTelemetry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<RedisTelemetryWire> {
    if (!actor) throw new SuperadminCacheUnauthenticatedException();
    return this.queryService.getRedisTelemetry();
  }

  /** Returns active tenant gyms eligible for scoped cache invalidation (zero owner PII). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapCacheTenantsToRag)
  @Get('tenants')
  @ApiOperation({ summary: 'List active tenants eligible for scoped cache flush' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenants loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listTenants(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<CacheTenantWire[]> {
    if (!actor) throw new SuperadminCacheUnauthenticatedException();
    return this.queryService.listTenants();
  }
}
