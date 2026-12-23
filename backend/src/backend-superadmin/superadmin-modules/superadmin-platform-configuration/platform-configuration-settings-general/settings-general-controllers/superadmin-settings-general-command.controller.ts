// RESPONSIBILITY: CQRS write controller for PATCH /api/v1/superadmin/settings/:id (Rules 12, 44, 48, 83, 103).
// FLOW: HTTP PATCH -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess (idempotent, redacted).

import {
  Body,
  Controller,
  Headers,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminSettingUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-dto/superadmin-settings-general-update.dto';
import { SuperadminSettingUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-exceptions/superadmin-settings-general.exceptions';
import { SuperadminSettingsGeneralOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-orchestrator.service';

import type { PlatformSettingWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key and redacted responses on setting updates. */
@ApiTags('Superadmin — Platform Settings')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/settings')
export class SuperadminSettingsGeneralCommandController {
  constructor(private readonly orchestrator: SuperadminSettingsGeneralOrchestratorService) {}

  /** Updates one platform setting value idempotently (sensitive keys stored as AES-256-GCM only). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update a single platform setting value' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Setting updated.' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid value for setting dataType.',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Setting not found.' })
  async updateSetting(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminSettingUpdateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PlatformSettingWire; requestId: string }> {
    if (!actor) throw new SuperadminSettingUnauthenticatedException();
    const result = await this.orchestrator.updateSetting(
      id,
      dto,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
