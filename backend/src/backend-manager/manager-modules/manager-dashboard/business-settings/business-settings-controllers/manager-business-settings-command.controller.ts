// RESPONSIBILITY: Thin command HTTP controller owning PATCH /api/v1/manager/settings (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<ManagerAllSettingsWire>.

import { Body, Controller, Headers, HttpStatus, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ManagerAllSettingsResponseDto } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-response.dto';
import { UpdateBusinessSettingsDto } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-write.dto';
import { BusinessSettingsUnauthenticatedException } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-exceptions/manager-business-settings.exceptions';
import { ManagerBusinessSettingsOrchestratorService } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-services/manager-business-settings-orchestrator.service';

import type { ManagerAllSettingsWire } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key on partial business settings updates. */
@ApiTags('Manager — Business Settings')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/settings')
export class ManagerBusinessSettingsCommandController {
  constructor(private readonly orchestrator: ManagerBusinessSettingsOrchestratorService) {}

  /** Partially updates one or more gym business settings sections atomically. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update manager business settings sections' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerAllSettingsResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload, timezone, URL scheme, or empty update.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  async updateSettings(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpdateBusinessSettingsDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: ManagerAllSettingsWire; requestId: string }> {
    if (!actor) throw new BusinessSettingsUnauthenticatedException();
    const result = await this.orchestrator.updateSettings(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
