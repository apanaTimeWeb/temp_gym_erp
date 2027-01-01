// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/release-notes (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> JwtAuthGuard -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminReleaseNoteUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-exceptions/superadmin-release-notes.exceptions';
import { mapReleaseNotesOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-mappers/superadmin-release-notes-rag.mapper';
import { SuperadminReleaseNotesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-services/superadmin-release-notes-query.service';

import type { ReleaseNotesOverviewPayload } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-types/superadmin-release-notes.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving platform release notes + read-only global flags projection. */
@ApiTags('Superadmin — Platform Release Notes')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/release-notes')
export class SuperadminReleaseNotesQueryController {
  constructor(private readonly queryService: SuperadminReleaseNotesQueryService) {}

  /** Returns active release notes and read-only global feature flags projection. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapReleaseNotesOverviewToRag)
  @Get()
  @ApiOperation({ summary: 'List release notes (with read-only feature flags projection)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Release notes loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async getOverview(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ReleaseNotesOverviewPayload> {
    if (!actor) throw new SuperadminReleaseNoteUnauthenticatedException();
    return this.queryService.getOverview();
  }
}
