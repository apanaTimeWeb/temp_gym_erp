// RESPONSIBILITY: CQRS write controller for PATCH /api/v1/superadmin/white-labeling/domains/:id/status (Rules 12, 44, 48, 83, 103).
// FLOW: HTTP PATCH -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess (idempotent).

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

import { SuperadminWhiteLabelUpdateStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-dto/superadmin-white-labeling-settings.dto';
import { SuperadminWhiteLabelUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-exceptions/superadmin-white-labeling-settings.exceptions';
import { SuperadminWhiteLabelOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-orchestrator.service';

import type { WhiteLabelDomainWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing durable UUIDv4 Idempotency-Key on domain verification transitions. */
@ApiTags('Superadmin — White-Labeling & Domains')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/white-labeling/domains')
export class SuperadminWhiteLabelCommandController {
  constructor(private readonly orchestrator: SuperadminWhiteLabelOrchestratorService) {}

  /** Updates custom domain verification and SSL status idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/status')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update custom domain verification status' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Domain status updated.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Domain not found.' })
  async updateDomainStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuperadminWhiteLabelUpdateStatusDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: WhiteLabelDomainWire; requestId: string }> {
    if (!actor) throw new SuperadminWhiteLabelUnauthenticatedException();
    const result = await this.orchestrator.updateDomainStatus(
      id,
      dto,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
