// RESPONSIBILITY: Thin read-only HTTP controller owning GET /api/v1/manager/profile with RAG projection (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<ManagerProfileWireData> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ManagerProfileFormatQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-dto/manager-profile-and-security-query.dto';
import { ManagerProfileEnvelopeResponseDto } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-dto/manager-profile-and-security-response.dto';
import { ManagerProfileUnauthenticatedException } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-exceptions/manager-profile-and-security.exceptions';
import { mapProfileToRag } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-mappers/manager-profile-and-security-rag.mapper';
import { ManagerProfileAndSecurityQueryService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-query.service';

import type { ManagerProfileWireData } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/manager/profile 1:1. */
@ApiTags('Manager — Profile & Security')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/profile')
export class ManagerProfileAndSecurityQueryController {
  constructor(private readonly queryService: ManagerProfileAndSecurityQueryService) {}

  /** Fetches authenticated manager profile (`?format=rag` emits PII-masked Markdown). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ManagerProfileWireData>(mapProfileToRag)
  @Get()
  @ApiOperation({ summary: 'Fetch authenticated manager profile' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerProfileEnvelopeResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Manager account not found.' })
  async fetchProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerProfileFormatQueryDto,
  ): Promise<ManagerProfileWireData> {
    if (!actor) throw new ManagerProfileUnauthenticatedException();
    return this.queryService.getProfile(actor.userId);
  }
}
