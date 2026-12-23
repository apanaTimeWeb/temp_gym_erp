// RESPONSIBILITY: Exposes CQRS read endpoints for /api/v1/superadmin/gyms (Rules 12, 44, 48, 81, 83, 94, 117).
// FLOW: HTTP GET -> JwtAuthGuard -> RolesGuard(SUPERADMIN) -> SuperadminGymsOrchestratorService -> ApiSuccess / RAG markdown.

import { Controller, Get, Param, ParseUUIDPipe, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Roles } from '@/core/decorators/roles.decorator';

import { SuperadminGymsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gyms-list-query.dto';
import { mapSuperadminGymsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym-rag.mapper';
import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';

import type {
  SuperadminGymStatsPayload,
  SuperadminGymWireRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { Response } from 'express';

/** Query controller serving platform gym directory, stats, lookup, and documented export stub. */
@ApiTags('Superadmin — Gyms Directory')
@ApiBearerAuth()
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/gyms')
export class SuperadminGymsQueryController {
  constructor(private readonly orchestrator: SuperadminGymsOrchestratorService) {}

  /** Returns filtered paginated gyms list (supports ?format=rag markdown projection). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminGymsToRag)
  @Get()
  @ApiOperation({ summary: 'List platform gyms with search, filter, sort, and pagination' })
  async listGyms(
    @Query() query: SuperadminGymsListQueryDto,
  ): Promise<{ data: SuperadminGymWireRecord[]; meta: PaginationMeta }> {
    return this.orchestrator.listGyms(query);
  }

  /** Returns aggregate gym counts matching GymStatsSchema. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('stats')
  @ApiOperation({ summary: 'Aggregate gym tenant counts by status axis' })
  async getStats(): Promise<SuperadminGymStatsPayload> {
    return this.orchestrator.getStats();
  }

  /** Documented Rule 81 stub until BullMQ async CSV export worker lands in Wave 2D. */
  @RateLimitTier(RATE_LIMIT_TIERS.EXPORT)
  @Get('export')
  @ApiOperation({ summary: 'Export gyms directory (documented stub pending Wave 2D async job)' })
  @ApiResponse({
    status: 200,
    description: 'Stub acknowledgement emitted with X-Stub-Response: true.',
  })
  exportGyms(@Res({ passthrough: true }) res: Response): { status: string; queued: false } {
    res.setHeader(HTTP_HEADERS.X_STUB_RESPONSE, 'true');
    return { status: 'EXPORT_JOB_PENDING_WAVE_2D', queued: false };
  }

  /** Returns single sanitized gym tenant by UUIDv4. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminGymsToRag)
  @Get(':gymId')
  @ApiOperation({ summary: 'Get gym tenant details by UUID' })
  async getGymById(
    @Param('gymId', new ParseUUIDPipe({ version: '4' })) gymId: string,
  ): Promise<SuperadminGymWireRecord> {
    return this.orchestrator.getGymById(gymId);
  }
}
