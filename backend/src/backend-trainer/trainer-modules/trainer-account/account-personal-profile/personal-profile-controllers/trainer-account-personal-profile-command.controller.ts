// RESPONSIBILITY: Thin CQRS-Lite command controller owning PATCH /api/v1/trainer/profile with Rule 103 idempotency (Rules 9, 12, 44, 48, 83, 103, 116).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import { Body, Controller, Headers, HttpCode, HttpStatus, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  TrainerAccountPersonalProfileEnvelopeResponseDto,
  TrainerAccountPersonalProfileResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-response.dto';
import { UpdateTrainerAccountPersonalProfileDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-write.dto';
import { TrainerAccountPersonalProfileUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-exceptions/trainer-account-personal-profile.exceptions';
import { TrainerAccountPersonalProfileOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-services/trainer-account-personal-profile-orchestrator.service';

import type { TrainerProfileCommandEnvelope } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-types/trainer-account-personal-profile.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write HTTP controller for trainer personal profile updates (password belongs strictly to account-security). */
@ApiTags('Trainer — Account Personal Profile')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@Controller('trainer/profile')
export class TrainerAccountPersonalProfileCommandController {
  constructor(private readonly orchestrator: TrainerAccountPersonalProfileOrchestratorService) {}

  /** Updates authenticated trainer personal, coaching, and encrypted payout fields atomically. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch()
  @ApiHeader({
    name: HTTP_HEADERS.IDEMPOTENCY_KEY,
    required: true,
    description: 'RFC-4122 UUIDv4 key (reused on retries; 409 on payload mismatch)',
  })
  @ApiOperation({ summary: 'Update authenticated trainer personal profile' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerAccountPersonalProfileEnvelopeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload, phone, IFSC, or missing key.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'TRAINER role and tenant scope required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active trainer staff profile not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch or in progress.' })
  async updateProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpdateTrainerAccountPersonalProfileDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerProfileCommandEnvelope<TrainerAccountPersonalProfileResponseDto>> {
    if (!actor) {
      throw new TrainerAccountPersonalProfileUnauthenticatedException();
    }
    const result = await this.orchestrator.updateProfile(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
