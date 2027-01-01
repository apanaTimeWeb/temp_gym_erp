// RESPONSIBILITY: CQRS read controller for GET /infrastructure, /uptime-history, /api-health (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminInfrastructureNodesQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-dto/superadmin-infrastructure.dto';
import { SuperadminInfrastructureUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-exceptions/superadmin-infrastructure.exceptions';
import {
  mapApiHealthToRag,
  mapInfrastructureNodesToRag,
  mapUptimeHistoryToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-mappers/superadmin-infrastructure-rag.mapper';
import { SuperadminInfrastructureQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-services/superadmin-infrastructure-query.service';

import type {
  InfrastructureApiHealthWire,
  InfrastructureNodeWire,
  InfrastructureUptimePointWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-types/superadmin-infrastructure.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving live runtime node probes, uptime history, and API health metrics. */
@ApiTags('Superadmin — System Ops Infrastructure')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/system-ops/infrastructure')
export class SuperadminInfrastructureQueryController {
  constructor(private readonly queryService: SuperadminInfrastructureQueryService) {}

  /** Returns live probed health of app runtime, PostgreSQL MASTER_DB, and Redis. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapInfrastructureNodesToRag)
  @Get()
  @ApiOperation({ summary: 'List live probed infrastructure nodes' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Infrastructure nodes loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listNodes(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminInfrastructureNodesQueryDto,
  ): Promise<InfrastructureNodeWire[]> {
    if (!actor) throw new SuperadminInfrastructureUnauthenticatedException();
    return this.queryService.listNodes(query.statusFilter);
  }

  /** Returns persisted uptime history samples ([] honestly when no TSDB is connected). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapUptimeHistoryToRag)
  @Get('uptime-history')
  @ApiOperation({ summary: 'Get 24h infrastructure uptime history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Uptime history loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getUptimeHistory(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<InfrastructureUptimePointWire[]> {
    if (!actor) throw new SuperadminInfrastructureUnauthenticatedException();
    return this.queryService.getUptimeHistory();
  }

  /** Returns real Prometheus HTTP metrics and recent FAILED outbox incidents. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapApiHealthToRag)
  @Get('api-health')
  @ApiOperation({ summary: 'Get live API latency percentiles and recent outbox incidents' })
  @ApiResponse({ status: HttpStatus.OK, description: 'API health loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getApiHealth(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<InfrastructureApiHealthWire> {
    if (!actor) throw new SuperadminInfrastructureUnauthenticatedException();
    return this.queryService.getApiHealth();
  }
}
