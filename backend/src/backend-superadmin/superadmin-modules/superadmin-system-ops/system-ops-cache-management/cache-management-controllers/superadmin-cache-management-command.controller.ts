// RESPONSIBILITY: CQRS write controller for POST /redis/flush-global and /redis/flush-tenant (Rules 12, 44, 48, 83, 103).
// FLOW: HTTP POST -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess (idempotent).

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminCacheFlushTenantDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-dto/superadmin-cache-management.dto';
import { SuperadminCacheUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-exceptions/superadmin-cache-management.exceptions';
import { SuperadminCacheManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-orchestrator.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across both scoped cache flush commands. */
@ApiTags('Superadmin — System Ops Cache Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/infrastructure')
export class SuperadminCacheManagementCommandController {
  constructor(private readonly orchestrator: SuperadminCacheManagementOrchestratorService) {}

  /** Safely clears cache:* keys across all tenants (503 honestly when Redis is offline). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('redis/flush-global')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Clear scoped cache:* keys across all tenants' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Global cache cleared.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Redis unavailable.' })
  async flushGlobalCache(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminCacheUnauthenticatedException();
    const result = await this.orchestrator.flushGlobalCache(key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Safely clears cache:*:{tenantId}:* keys for verified active gyms only. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('redis/flush-tenant')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Clear scoped Redis cache keys for selected active tenants' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Selected tenant cache cleared.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Tenant UUID not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Redis unavailable.' })
  async flushTenantCache(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminCacheFlushTenantDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminCacheUnauthenticatedException();
    const result = await this.orchestrator.flushTenantCache(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
