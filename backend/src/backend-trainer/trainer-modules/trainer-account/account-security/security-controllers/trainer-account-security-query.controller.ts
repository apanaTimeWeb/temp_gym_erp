// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /api/v1/trainer/trainer_profile/security with RAG projection (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess<Posture> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerAccountSecurityFormatQueryDto } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-dto/trainer-account-security-query.dto';
import { TrainerAccountSecurityPostureEnvelopeResponseDto } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-dto/trainer-account-security-response.dto';
import { TrainerAccountSecurityUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-exceptions/trainer-account-security.exceptions';
import { mapSecurityPostureToRag } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-mappers/trainer-account-security-rag.mapper';
import { TrainerAccountSecurityQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-query.service';

import type { TrainerSecurityPostureWireData } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller exposing authenticated trainer security posture (GET /api/v1/trainer/profile remains owned by account-personal-profile). */
@ApiTags('Trainer — Account Security')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@Controller('trainer/trainer_profile')
export class TrainerAccountSecurityQueryController {
  constructor(private readonly queryService: TrainerAccountSecurityQueryService) {}

  /** Fetches authenticated trainer security posture (`?format=rag` emits email-masked Markdown). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<TrainerSecurityPostureWireData>(mapSecurityPostureToRag)
  @Get('security')
  @ApiOperation({ summary: 'Fetch authenticated trainer account security posture' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerAccountSecurityPostureEnvelopeResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'TRAINER role and tenant scope required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active trainer security account not found.' })
  async fetchSecurityPosture(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerAccountSecurityFormatQueryDto,
  ): Promise<TrainerSecurityPostureWireData> {
    if (!actor) {
      throw new TrainerAccountSecurityUnauthenticatedException();
    }
    return this.queryService.getSecurityPosture(actor.userId);
  }
}
