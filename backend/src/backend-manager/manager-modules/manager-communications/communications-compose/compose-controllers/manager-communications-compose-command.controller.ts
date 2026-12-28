// RESPONSIBILITY: Thin command HTTP controller queuing idempotent manager campaigns (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<CommCampaignWire>.

import { Body, Controller, Headers, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { CommCampaignResponseDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-response.dto';
import { SendCampaignDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-write.dto';
import { ComposeUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-exceptions/manager-communications-compose.exceptions';
import { ManagerCommComposeOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-services/manager-communications-compose-orchestrator.service';

import type { CommCampaignWire } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key on campaign queuing. */
@ApiTags('Manager — Communications Compose')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/communications/campaigns')
export class ManagerCommComposeCommandController {
  constructor(private readonly orchestrator: ManagerCommComposeOrchestratorService) {}

  /** Queues an outbound campaign draft strictly inside caller gym/branch scope. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Queue an idempotent outbound manager campaign' })
  @ApiResponse({ status: HttpStatus.CREATED, type: CommCampaignResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or missing email subject.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch.' })
  async sendCampaign(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SendCampaignDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: CommCampaignWire; requestId: string }> {
    if (!actor) throw new ComposeUnauthenticatedException();
    const result = await this.orchestrator.sendCampaign(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
