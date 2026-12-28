// RESPONSIBILITY: Thin CQRS-Lite command controller owning PATCH /api/v1/trainer/trainer_profile/password (Rules 9, 12, 44, 48, 83, 103, 116).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess<null> + X-Cache: IDEMPOTENCY_HIT.

import { Body, Controller, Headers, HttpCode, HttpStatus, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerAccountSecurityPasswordEnvelopeResponseDto } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-dto/trainer-account-security-response.dto';
import { UpdateTrainerAccountSecurityPasswordDto } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-dto/trainer-account-security-write.dto';
import { TrainerAccountSecurityUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-exceptions/trainer-account-security.exceptions';
import { TrainerAccountSecurityOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-services/trainer-account-security-orchestrator.service';

import type { TrainerSecurityCommandEnvelope } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key and returning data: null strictly matching FE Zod contract. */
@ApiTags('Trainer — Account Security')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@Controller('trainer/trainer_profile')
export class TrainerAccountSecurityCommandController {
  constructor(private readonly orchestrator: TrainerAccountSecurityOrchestratorService) {}

  /** Updates authenticated trainer password and revokes all other active device sessions atomically. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('password')
  @ApiHeader({
    name: HTTP_HEADERS.IDEMPOTENCY_KEY,
    required: true,
    description: 'RFC-4122 UUIDv4 key (reused on retries; 409 on payload mismatch)',
  })
  @ApiOperation({ summary: 'Update authenticated trainer password' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerAccountSecurityPasswordEnvelopeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload, mismatch, unchanged password, or missing key.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required or current password incorrect.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'TRAINER role and tenant scope required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active trainer security account not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch or in progress.' })
  async updatePassword(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpdateTrainerAccountSecurityPasswordDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerSecurityCommandEnvelope<null>> {
    if (!actor) {
      throw new TrainerAccountSecurityUnauthenticatedException();
    }
    const result = await this.orchestrator.updatePassword(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
