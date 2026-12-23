// RESPONSIBILITY: Exposes GET /api/v1/superadmin/gym-detail/business-overview (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> SuperadminGymsDetailOrchestratorService -> ApiSuccess / RAG markdown.

import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Roles } from '@/core/decorators/roles.decorator';

import { SuperadminGymDetailQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-dto/superadmin-gyms-detail-query.dto';
import { mapSuperadminGymDetailToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-mappers/superadmin-gyms-detail-rag.mapper';
import { SuperadminGymsDetailOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-services/superadmin-gyms-detail-orchestrator.service';

import type { SuperadminGymDetailPayload } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Query controller matching SUPERADMIN_GYMS_DETAIL_API.GYM_DETAIL.BACKEND_API.BY_GYM 1:1. */
@ApiTags('Superadmin — Gyms Detail')
@ApiBearerAuth()
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/gym-detail')
export class SuperadminGymsDetailQueryController {
  constructor(private readonly orchestrator: SuperadminGymsDetailOrchestratorService) {}

  /** Returns gym business-overview matching SuperadminGymDetailResponseSchema. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminGymDetailToRag)
  @Get('business-overview')
  @ApiOperation({ summary: 'Get gym business overview and recent lifecycle events' })
  async getBusinessOverview(
    @Query() query: SuperadminGymDetailQueryDto,
  ): Promise<SuperadminGymDetailPayload> {
    return this.orchestrator.getBusinessOverview(query.gymId);
  }
}
