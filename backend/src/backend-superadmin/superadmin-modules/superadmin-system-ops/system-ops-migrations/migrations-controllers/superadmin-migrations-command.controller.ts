// RESPONSIBILITY: CQRS write controller for POST /api/v1/superadmin/system-ops/migrations/trigger (Rules 12, 44, 48, 83, 103).
// FLOW: HTTP POST -> RolesGuard(SUPERADMIN) -> Orchestrator -> 202 Accepted ApiSuccess (idempotent).

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminTriggerMigrationDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-dto/superadmin-migrations.dto';
import { SuperadminMigrationsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-exceptions/superadmin-migrations.exceptions';
import { SuperadminMigrationsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-orchestrator.service';

import type { MigrationTriggerWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key for confirmed tenant rollout triggers. */
@ApiTags('Superadmin — System Ops Migrations')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/migrations')
export class SuperadminMigrationsCommandController {
  constructor(private readonly orchestrator: SuperadminMigrationsOrchestratorService) {}

  /** Queues honest PENDING schema rollout runs across active non-deleted tenants. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post('trigger')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Queue schema migration rollout across active tenant databases' })
  @ApiResponse({ status: HttpStatus.ACCEPTED, description: 'Schema rollout queued.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'No active tenants or already queued.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async triggerRollout(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminTriggerMigrationDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: MigrationTriggerWire; requestId: string }> {
    if (!actor) throw new SuperadminMigrationsUnauthenticatedException();
    const result = await this.orchestrator.triggerRollout(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
