// RESPONSIBILITY: Exposes CQRS read endpoints for /api/v1/superadmin/gyms with static routes before :gymId (Rules 12, 44, 48, 81, 83, 94, 117).
// FLOW: HTTP GET -> JwtAuthGuard -> RolesGuard(SUPERADMIN) -> SuperadminGymsOrchestratorService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminGymsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gyms-list-query.dto';
import { SuperadminGymUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { mapSuperadminGymsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym-rag.mapper';
import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';

import type {
  SuperadminGymPlanOptionWire,
  SuperadminGymStatsPayload,
  SuperadminGymWireRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller serving platform gym directory, plans dropdown, stats, lookup, and documented export stub. */
@ApiTags('Superadmin — Gyms Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/gyms')
export class SuperadminGymsQueryController {
  constructor(private readonly orchestrator: SuperadminGymsOrchestratorService) {}

  /** Returns filtered paginated gyms list (supports ?format=rag markdown projection). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminGymsToRag)
  @Get()
  @ApiOperation({ summary: 'List platform gyms with search, filter, sort, and pagination' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Gyms list loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listGyms(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminGymsListQueryDto,
  ): Promise<{ data: SuperadminGymWireRecord[]; meta: PaginationMeta }> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.listGyms(query);
  }

  /** Static plans endpoint declared before :gymId matching SuperadminGymsPlanOptionSchema. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('plans')
  @ApiOperation({ summary: 'List active SaaS plans for onboarding and edit dropdowns' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscription plans loaded.' })
  async listPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<SuperadminGymPlanOptionWire[]> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.listPlans();
  }

  /** Returns aggregate gym counts matching GymStatsSchema. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('stats')
  @ApiOperation({ summary: 'Aggregate gym tenant counts by status axis' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Stats loaded.' })
  async getStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<SuperadminGymStatsPayload> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.getStats();
  }

  /** Documented Rule 81 stub until BullMQ async CSV export worker lands in Wave 2D. */
  @RateLimitTier(RATE_LIMIT_TIERS.EXPORT)
  @Get('export')
  @ApiOperation({ summary: 'Export gyms directory (documented stub pending Wave 2D async job)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Stub acknowledgement emitted with X-Stub-Response: true.',
  })
  exportGyms(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Res({ passthrough: true }) res: Response,
  ): { status: string; queued: false } {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    res.setHeader(HTTP_HEADERS.X_STUB_RESPONSE, 'true');
    return { status: 'EXPORT_JOB_PENDING_WAVE_2D', queued: false };
  }

  /** Returns single sanitized gym tenant by UUID. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminGymsToRag)
  @Get(':gymId')
  @ApiOperation({ summary: 'Get gym tenant details by UUID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Gym loaded.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Gym not found.' })
  async getGymById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('gymId', ParseUUIDPipe) gymId: string,
  ): Promise<SuperadminGymWireRecord> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.getGymById(gymId);
  }
}
