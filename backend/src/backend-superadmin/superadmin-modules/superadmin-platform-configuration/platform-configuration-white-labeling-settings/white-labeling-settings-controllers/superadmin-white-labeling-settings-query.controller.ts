// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/white-labeling/domains (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess / RAG markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminWhiteLabelListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-dto/superadmin-white-labeling-settings.dto';
import { SuperadminWhiteLabelUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-exceptions/superadmin-white-labeling-settings.exceptions';
import { mapWhiteLabelDomainsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-mappers/superadmin-white-labeling-settings-rag.mapper';
import { SuperadminWhiteLabelQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-query.service';

import type { WhiteLabelDomainWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving custom white-label domain rows filtered by search and status. */
@ApiTags('Superadmin — White-Labeling & Domains')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/white-labeling/domains')
export class SuperadminWhiteLabelQueryController {
  constructor(private readonly queryService: SuperadminWhiteLabelQueryService) {}

  /** Returns active custom domains matching optional search and status filters. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapWhiteLabelDomainsToRag)
  @Get()
  @ApiOperation({ summary: 'List custom white-label domains' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Domains loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listDomains(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminWhiteLabelListQueryDto,
  ): Promise<WhiteLabelDomainWire[]> {
    if (!actor) throw new SuperadminWhiteLabelUnauthenticatedException();
    return this.queryService.listDomains(query);
  }
}
