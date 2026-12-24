// RESPONSIBILITY: Thin CQRS write controller for POST /api/v1/admin/settings/updateSettings (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess (idempotent, redacted).

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminSettingsUpdateDto } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-request.dto';
import { AdminSettingsResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-response.dto';
import { AdminSettingsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-exceptions/admin-settings-management.exceptions';
import { AdminSettingsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-orchestrator.service';

import type { AdminSettingsPayload } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key and read-only `twoFactorAuth` on settings updates. */
@ApiTags('Admin — Settings Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/settings')
export class AdminSettingsManagementCommandController {
  constructor(private readonly orchestrator: AdminSettingsManagementOrchestratorService) {}

  /** Updates one or more settings sections atomically and idempotently (secrets encrypted at rest). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('updateSettings')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'RFC-4122 UUIDv4 idempotency key.',
  })
  @ApiOperation({ summary: 'Update one or more gym settings sections atomically' })
  @ApiResponse({
    status: HttpStatus.OK,
    type: AdminSettingsResponseDto,
    description: 'Settings updated (secrets masked in response).',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload, empty body, or twoFactorAuth mutation.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key conflict or request in progress.' })
  async updateSettings(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: AdminSettingsUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: AdminSettingsPayload; requestId: string }> {
    if (!actor) {
      throw new AdminSettingsUnauthenticatedException();
    }
    const result = await this.orchestrator.updateSettings(dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
