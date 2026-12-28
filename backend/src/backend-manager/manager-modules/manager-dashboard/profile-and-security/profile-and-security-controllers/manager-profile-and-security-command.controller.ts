// RESPONSIBILITY: Thin command HTTP controller owning PATCH /api/v1/manager/profile and PATCH /api/v1/manager/profile/password (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import { Body, Controller, Headers, HttpCode, HttpStatus, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerPasswordUpdateEnvelopeResponseDto,
  ManagerProfileEnvelopeResponseDto,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-dto/manager-profile-and-security-response.dto';
import {
  UpdateManagerPasswordDto,
  UpdateManagerProfileDto,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-dto/manager-profile-and-security-write.dto';
import { ManagerProfileUnauthenticatedException } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-exceptions/manager-profile-and-security.exceptions';
import { ManagerProfileAndSecurityOrchestratorService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-orchestrator.service';

import type {
  ManagerPasswordUpdateWireData,
  ManagerProfileCommandEnvelope,
  ManagerProfileWireData,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key on manager profile and password mutations. */
@ApiTags('Manager — Profile & Security')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/profile')
export class ManagerProfileAndSecurityCommandController {
  constructor(private readonly orchestrator: ManagerProfileAndSecurityOrchestratorService) {}

  /** Updates authenticated manager name and phone atomically. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch()
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update authenticated manager profile details' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerProfileEnvelopeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or phone bounds.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  async updateProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpdateManagerProfileDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ManagerProfileCommandEnvelope<ManagerProfileWireData>> {
    if (!actor) throw new ManagerProfileUnauthenticatedException();
    const result = await this.orchestrator.updateProfile(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Changes authenticated manager password and revokes all other active device sessions. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('password')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update authenticated manager password' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerPasswordUpdateEnvelopeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Mismatch or unchanged password.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Current password incorrect.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  async updatePassword(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpdateManagerPasswordDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ManagerProfileCommandEnvelope<ManagerPasswordUpdateWireData>> {
    if (!actor) throw new ManagerProfileUnauthenticatedException();
    const result = await this.orchestrator.updatePassword(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
