// RESPONSIBILITY: Exposes GET /api/v1/superadmin/team and idempotent PATCH /api/v1/superadmin/team/alerts (Rules 12, 44, 48, 83, 103, 117).
// FLOW: HTTP request -> RolesGuard(SUPERADMIN) -> SuperadminTeamOrchestratorService -> ApiSuccess.

import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminTeamAlertPreferencesUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-dto/superadmin-team-alerts-update.dto';
import { SuperadminTeamUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-exceptions/superadmin-team-management.exceptions';
import { mapSuperadminTeamToRag } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-mappers/superadmin-team-rag.mapper';
import { SuperadminTeamOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-services/superadmin-team-orchestrator.service';

import type { SuperadminTeamResponsePayload } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-types/superadmin-team-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Controller serving platform team RBAC overview and idempotent alert preference toggles. */
@ApiTags('Superadmin — Team & RBAC')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/team')
export class SuperadminTeamController {
  constructor(private readonly orchestrator: SuperadminTeamOrchestratorService) {}

  /** Returns active SUPERADMIN team users, roles, and alert preferences. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSuperadminTeamToRag)
  @Get()
  @ApiOperation({ summary: 'Get platform team users, RBAC roles, and alert preferences' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Team overview loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getTeamOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<SuperadminTeamResponsePayload> {
    if (!actor) throw new SuperadminTeamUnauthenticatedException();
    return this.orchestrator.getTeamOverview();
  }

  /** Toggles alert preference states atomically with durable PG idempotency and returns data: null. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('alerts')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update platform operational alert preferences' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Alert preferences updated.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Alert preference not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async updateAlerts(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminTeamAlertPreferencesUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new SuperadminTeamUnauthenticatedException();
    const result = await this.orchestrator.updateAlertPreferences(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
