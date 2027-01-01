// RESPONSIBILITY: CQRS write controller for POST /api/v1/superadmin/integrations/keys (Rules 12, 44, 48, 52, 83, 103).
// FLOW: HTTP POST -> RolesGuard(SUPERADMIN) -> Orchestrator -> 201 ApiSuccess (secretKey shown once, redacted on replay).

import { Body, Controller, Headers, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminGenerateApiKeyDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-dto/superadmin-integrations-management-create-key.dto';
import { SuperadminIntegrationUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-exceptions/superadmin-integrations-management.exceptions';
import { SuperadminIntegrationsManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-services/superadmin-integrations-management-orchestrator.service';

import type { GenerateApiKeyResultWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-types/superadmin-integrations-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller minting SHA-256-hashed developer API keys with redacted idempotency replay. */
@ApiTags('Superadmin — Platform Integrations Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/integrations')
export class SuperadminIntegrationsManagementCommandController {
  constructor(private readonly orchestrator: SuperadminIntegrationsManagementOrchestratorService) {}

  /** Generates a tenant-scoped API key returning plaintext secretKey once (never persisted). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('keys')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Generate a scoped developer API key for an active gym tenant' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Key created; secretKey returned once only (redacted on idempotent replay).',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or tenant.' })
  async generateApiKey(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminGenerateApiKeyDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    success: true;
    message: string;
    data: GenerateApiKeyResultWire;
    requestId: string;
  }> {
    if (!actor) throw new SuperadminIntegrationUnauthenticatedException();
    const result = await this.orchestrator.generateApiKey(dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
