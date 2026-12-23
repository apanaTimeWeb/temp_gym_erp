// RESPONSIBILITY: Exposes GET /api/v1/superadmin/gym-detail/business-overview with RBAC and RAG projection (Rules 12, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> SuperadminGymsDetailOrchestratorService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminGymDetailQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-dto/superadmin-gyms-detail-query.dto';
import { SuperadminGymDetailUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-exceptions/superadmin-gyms-detail.exceptions';
import { mapSuperadminGymDetailToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-mappers/superadmin-gyms-detail-rag.mapper';
import { SuperadminGymsDetailOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-services/superadmin-gyms-detail-orchestrator.service';

import type { SuperadminGymDetailPayload } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller matching SUPERADMIN_GYMS_DETAIL_API.GYM_DETAIL.BACKEND_API.BY_GYM 1:1. */
@ApiTags('Superadmin — Gyms Detail')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/gym-detail')
export class SuperadminGymsDetailQueryController {
  constructor(private readonly orchestrator: SuperadminGymsDetailOrchestratorService) {}

  /** Returns live gym business-overview matching SuperadminGymDetailResponseSchema. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminGymDetailToRag)
  @Get('business-overview')
  @ApiOperation({ summary: 'Get live gym business overview, subscription, usage, and tickets' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Gym detail overview loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid gymId UUID.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Gym record not found.' })
  async getBusinessOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminGymDetailQueryDto,
  ): Promise<SuperadminGymDetailPayload> {
    if (!actor) throw new SuperadminGymDetailUnauthenticatedException();
    return this.orchestrator.getBusinessOverview(query.gymId);
  }
}
