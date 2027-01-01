// RESPONSIBILITY: CQRS read controller for /api/v1/superadmin/settings and /governance (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / secret-free RAG markdown.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminSettingUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-exceptions/superadmin-settings-general.exceptions';
import {
  mapGovernanceToRag,
  mapSettingsToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-mappers/superadmin-settings-general-rag.mapper';
import { SuperadminSettingsGeneralQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-query.service';

import type {
  PlatformSettingWire,
  SettingsGovernanceOverviewWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving general platform settings and DB-backed governance buckets. */
@ApiTags('Superadmin — Platform Settings')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/settings')
export class SuperadminSettingsGeneralQueryController {
  constructor(private readonly queryService: SuperadminSettingsGeneralQueryService) {}

  /** Returns all active platform settings (secret values strictly redacted to ''). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapSettingsToRag)
  @Get()
  @ApiOperation({ summary: 'List active platform settings (write-only secrets redacted)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Platform settings loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listSettings(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<PlatformSettingWire[]> {
    if (!actor) throw new SuperadminSettingUnauthenticatedException();
    return this.queryService.listSettings();
  }

  /** Static governance summary endpoint declared before any /:id route (Rule 12). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapGovernanceToRag)
  @Get('governance')
  @ApiOperation({ summary: 'Get real DB-backed platform settings governance summary' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Governance summary loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getGovernance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<SettingsGovernanceOverviewWire> {
    if (!actor) throw new SuperadminSettingUnauthenticatedException();
    return this.queryService.getGovernanceOverview();
  }
}
