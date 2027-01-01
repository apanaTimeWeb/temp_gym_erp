// RESPONSIBILITY: Exposes CQRS read endpoint GET /api/v1/superadmin/profile/security with RAG projection (Rules 12, 48, 83, 116, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryController -> Orchestrator -> ApiSuccess<SuperadminSecurityProfileWireData>.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminAccountSecurityUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-exceptions/superadmin-account-security.exceptions';
import { mapSuperadminAccountSecurityToRag } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-mappers/superadmin-account-security-rag.mapper';
import { SuperadminAccountSecurityOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-orchestrator.service';

import type { SuperadminSecurityProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller giving account-security strict 1:1 read ownership for 2FA & security status. */
@ApiTags('Superadmin — Account Security')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/profile')
export class SuperadminAccountSecurityQueryController {
  constructor(private readonly orchestrator: SuperadminAccountSecurityOrchestratorService) {}

  /** Returns sanitized security status (including 2FA flag) for the authenticated Superadmin. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SuperadminSecurityProfileWireData>(mapSuperadminAccountSecurityToRag)
  @Get('security')
  @ApiOperation({ summary: 'Get authenticated Superadmin security status (2FA flag & profile)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security status retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile not found.' })
  async getSecurityProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<SuperadminSecurityProfileWireData> {
    if (!actor) {
      throw new SuperadminAccountSecurityUnauthenticatedException();
    }
    return this.orchestrator.getSecurityProfile(actor.userId);
  }
}
