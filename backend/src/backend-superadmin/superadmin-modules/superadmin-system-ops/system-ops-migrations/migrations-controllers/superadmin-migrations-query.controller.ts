// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/system-ops/migrations (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ResponseInterceptor (data+meta / RAG markdown).

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminMigrationsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-dto/superadmin-migrations.dto';
import { SuperadminMigrationsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-exceptions/superadmin-migrations.exceptions';
import { mapMigrationsListToRag } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-mappers/superadmin-migrations-rag.mapper';
import { SuperadminMigrationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-query.service';

import type {
  MigrationLogWire,
  MigrationsPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving paginated schema rollout history from MASTER_DB.platform_tenant_migration_runs. */
@ApiTags('Superadmin — System Ops Migrations')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/migrations')
export class SuperadminMigrationsQueryController {
  constructor(private readonly queryService: SuperadminMigrationsQueryService) {}

  /** Returns paginated tenant schema rollout history with sanitized error summaries. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapMigrationsListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated tenant schema migration rollout runs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Migration history loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listRuns(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminMigrationsListQueryDto,
  ): Promise<{ data: MigrationLogWire[]; meta: MigrationsPaginationMeta; message: string }> {
    if (!actor) throw new SuperadminMigrationsUnauthenticatedException();
    return this.queryService.listRuns(query);
  }
}
