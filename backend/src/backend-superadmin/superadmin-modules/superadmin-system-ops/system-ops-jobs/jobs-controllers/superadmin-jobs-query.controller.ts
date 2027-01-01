// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/system-ops/jobs and /queue-health (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ResponseInterceptor (data+meta / RAG markdown).

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminJobsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-dto/superadmin-jobs.dto';
import { SuperadminJobsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-exceptions/superadmin-jobs.exceptions';
import {
  mapJobsListToRag,
  mapQueueHealthToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-mappers/superadmin-jobs-rag.mapper';
import { SuperadminJobsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-query.service';

import type {
  BackgroundJobWire,
  JobsPaginationMeta,
  QueueHealthWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving paginated jobs list and static /queue-health aggregates. */
@ApiTags('Superadmin — System Ops Jobs')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/jobs')
export class SuperadminJobsQueryController {
  constructor(private readonly queryService: SuperadminJobsQueryService) {}

  /** Lists paginated background jobs backed by MASTER_DB.events_outbox with redacted payloads. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapJobsListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated background jobs from MASTER_DB.events_outbox' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Background jobs loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listJobs(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminJobsListQueryDto,
  ): Promise<{ data: BackgroundJobWire[]; meta: JobsPaginationMeta; message: string }> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    return this.queryService.listJobs(query);
  }

  /** Static route returning per-queue waiting/failed/dead-letter counts and recent failures. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapQueueHealthToRag)
  @Get('queue-health')
  @ApiOperation({ summary: 'Get aggregated background job queue health and recent failures' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Queue health loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getQueueHealth(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<QueueHealthWire> {
    if (!actor) throw new SuperadminJobsUnauthenticatedException();
    return this.queryService.getQueueHealth();
  }
}
