// RESPONSIBILITY: Exposes GET /api/v1/superadmin/team and PATCH /api/v1/superadmin/team/alerts (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP request -> RolesGuard(SUPERADMIN) -> SuperadminTeamOrchestratorService -> ApiSuccess.

import { Body, Controller, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { Roles } from '@/core/decorators/roles.decorator';

import { SuperadminTeamAlertPreferencesUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-dto/superadmin-team-alerts-update.dto';
import { mapSuperadminTeamToRag } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-mappers/superadmin-team-rag.mapper';
import { SuperadminTeamOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-services/superadmin-team-orchestrator.service';

import type { SuperadminTeamResponsePayload } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-types/superadmin-team-management.types';

/** Controller serving platform team RBAC overview and alert preference toggles. */
@ApiTags('Superadmin — Team & RBAC')
@ApiBearerAuth()
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/team')
export class SuperadminTeamController {
  constructor(private readonly orchestrator: SuperadminTeamOrchestratorService) {}

  /** Returns active SUPERADMIN team users, roles, and alert preferences. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminTeamToRag)
  @Get()
  @ApiOperation({ summary: 'Get platform team users, RBAC roles, and alert preferences' })
  async getTeamOverview(): Promise<SuperadminTeamResponsePayload> {
    return this.orchestrator.getTeamOverview();
  }

  /** Toggles alert preference states atomically and returns data: null. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('alerts')
  @ApiOperation({ summary: 'Update platform operational alert preferences' })
  async updateAlerts(@Body() dto: SuperadminTeamAlertPreferencesUpdateDto): Promise<null> {
    return this.orchestrator.updateAlertPreferences(dto);
  }
}
