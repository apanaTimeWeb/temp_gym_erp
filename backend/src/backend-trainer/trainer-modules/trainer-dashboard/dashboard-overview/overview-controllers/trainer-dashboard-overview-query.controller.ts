// RESPONSIBILITY: Thin read-only controller owning GET /api/v1/trainer/trainer_dashboard/stats (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerDashboardStatsQueryDto } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-dto/trainer-dashboard-overview-query.dto';
import { TrainerDashboardStatsResponseDto } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-dto/trainer-dashboard-overview-response.dto';
import { TrainerDashboardUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-exceptions/trainer-dashboard-overview.exceptions';
import { mapDashboardStatsToRag } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-mappers/trainer-dashboard-overview-rag.mapper';
import { TrainerDashboardQueryService } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-services/trainer-dashboard-overview-query.service';

import type {
  TrainerDashboardSimpleResult,
  TrainerDashboardStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-types/trainer-dashboard-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller matching FE trainer_dashboard_overview.url_config.ts 1:1. */
@ApiTags('Trainer — Dashboard Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer/trainer_dashboard')
export class TrainerDashboardQueryController {
  constructor(private readonly queryService: TrainerDashboardQueryService) {}

  @RagResponse<TrainerDashboardStatsWire>(mapDashboardStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Get trainer operational dashboard overview stats' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerDashboardStatsResponseDto })
  async getStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerDashboardStatsQueryDto,
  ): Promise<TrainerDashboardSimpleResult<TrainerDashboardStatsWire>> {
    if (!actor) throw new TrainerDashboardUnauthenticatedException();
    return this.queryService.getStats(actor, query);
  }
}
