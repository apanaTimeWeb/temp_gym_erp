// RESPONSIBILITY: Exposes CQRS read endpoint GET /api/v1/superadmin/profile with RAG projection (Rules 12, 48, 83, 116, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> Orchestrator -> ApiSuccess<SuperadminAccountProfileWireData>.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminAccountProfileUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-exceptions/superadmin-account-profile-overview.exceptions';
import { mapSuperadminAccountProfileToRag } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-mappers/superadmin-account-profile-overview-rag.mapper';
import { SuperadminAccountProfileOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-services/superadmin-account-profile-overview-orchestrator.service';

import type { SuperadminAccountProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller serving the authenticated Superadmin personal profile overview. */
@ApiTags('Superadmin — Account Profile')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin')
export class SuperadminAccountProfileOverviewQueryController {
  constructor(private readonly orchestrator: SuperadminAccountProfileOverviewOrchestratorService) {}

  /** Returns sanitized profile details for the authenticated Superadmin (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SuperadminAccountProfileWireData>(mapSuperadminAccountProfileToRag)
  @Get('profile')
  @ApiOperation({ summary: 'Get authenticated Superadmin profile overview' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Profile retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile not found.' })
  async getProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<SuperadminAccountProfileWireData> {
    if (!actor) {
      throw new SuperadminAccountProfileUnauthenticatedException();
    }
    return this.orchestrator.getProfile(actor.userId);
  }
}
