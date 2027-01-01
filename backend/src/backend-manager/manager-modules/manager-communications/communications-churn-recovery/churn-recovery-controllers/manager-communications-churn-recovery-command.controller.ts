// RESPONSIBILITY: Thin command HTTP controller queuing idempotent win-back outreach messages (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<WinBackCampaignWire>.

import { Body, Controller, Headers, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { WinBackCampaignResponseDto } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-response.dto';
import { SendWinBackMessageDto } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-write.dto';
import { ChurnRecoveryUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-exceptions/manager-communications-churn-recovery.exceptions';
import { ManagerCommChurnRecoveryOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-services/manager-communications-churn-recovery-orchestrator.service';

import type { WinBackCampaignWire } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key on win-back outreach requests. */
@ApiTags('Manager — Communications Churn Recovery')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/communications')
export class ManagerCommChurnRecoveryCommandController {
  constructor(private readonly orchestrator: ManagerCommChurnRecoveryOrchestratorService) {}

  /** Queues a single win-back message for a churned member inside caller gym/branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('win-back')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Queue an idempotent win-back outreach message' })
  @ApiResponse({ status: HttpStatus.CREATED, type: WinBackCampaignResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload, UUID, or missing email subject.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target member not found in caller branch.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency payload mismatch or missing member email.' })
  async sendWinBackMessage(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SendWinBackMessageDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: WinBackCampaignWire; requestId: string }> {
    if (!actor) throw new ChurnRecoveryUnauthenticatedException();
    const result = await this.orchestrator.sendWinBackMessage(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
