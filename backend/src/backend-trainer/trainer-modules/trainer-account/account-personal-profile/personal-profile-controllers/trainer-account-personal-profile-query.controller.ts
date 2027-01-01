// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /api/v1/trainer/profile and ?format=rag projection (Rules 9, 12, 44, 48, 83, 116, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ResponseInterceptor (JSON or RAG markdown).

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerAccountPersonalProfileQueryDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-query.dto';
import {
  TrainerAccountPersonalProfileEnvelopeResponseDto,
  TrainerAccountPersonalProfileResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-response.dto';
import { TrainerAccountPersonalProfileUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-exceptions/trainer-account-personal-profile.exceptions';
import { mapTrainerProfileToRagMarkdown } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-mappers/trainer-account-personal-profile-rag.mapper';
import { TrainerAccountPersonalProfileQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-services/trainer-account-personal-profile-query.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only HTTP controller for trainer personal profile (Rule 48). */
@ApiTags('Trainer — Account Personal Profile')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@Controller('trainer/profile')
export class TrainerAccountPersonalProfileQueryController {
  constructor(private readonly queryService: TrainerAccountPersonalProfileQueryService) {}

  /**
   * Returns authenticated trainer personal profile with masked payout fields.
   * Supports ?format=rag returning token-optimized PII-masked markdown (Rule 117).
   */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapTrainerProfileToRagMarkdown)
  @Get()
  @ApiOperation({ summary: 'Get authenticated trainer personal profile' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerAccountPersonalProfileEnvelopeResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'TRAINER role and tenant scope required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active trainer staff profile not found.' })
  async getProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerAccountPersonalProfileQueryDto,
  ): Promise<TrainerAccountPersonalProfileResponseDto> {
    if (!actor) {
      throw new TrainerAccountPersonalProfileUnauthenticatedException();
    }
    return this.queryService.findProfileByActor(actor);
  }
}
