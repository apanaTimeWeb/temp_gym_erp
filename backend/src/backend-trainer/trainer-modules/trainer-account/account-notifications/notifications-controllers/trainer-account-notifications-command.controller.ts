// RESPONSIBILITY: Thin CQRS-Lite command controller owning PATCH /api/v1/trainer/trainer_notifications/read-all and /:id/read (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import {
  Controller,
  Headers,
  HttpCode,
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

import {
  TrainerNotificationReadEnvelopeDto,
  TrainerNotificationsMarkAllReadEnvelopeDto,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-dto/trainer-account-notifications-response.dto';
import { TrainerAccountNotificationsUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-exceptions/trainer-account-notifications.exceptions';
import { TrainerAccountNotificationsOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-orchestrator.service';

import type {
  TrainerNotificationItemWireData,
  TrainerNotificationsCommandEnvelope,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller matching FE url_config paths verbatim (static read-all placed before :id/read). */
@ApiTags('Trainer — Account Notifications')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@Controller('trainer/trainer_notifications')
export class TrainerAccountNotificationsCommandController {
  constructor(private readonly orchestrator: TrainerAccountNotificationsOrchestratorService) {}

  /** Marks all unread notifications belonging to the authenticated trainer as read. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('read-all')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Mark all trainer notifications as read' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerNotificationsMarkAllReadEnvelopeDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'TRAINER role and tenant scope required.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch.' })
  async markAllRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerNotificationsCommandEnvelope<null>> {
    if (!actor) {
      throw new TrainerAccountNotificationsUnauthenticatedException();
    }
    const result = await this.orchestrator.markAllRead(actor, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }

  /** Marks one trainer-owned notification as read and replays deterministically on retries. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id/read')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Mark a single trainer notification as read' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerNotificationReadEnvelopeDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notification UUID or missing key.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'TRAINER role and tenant scope required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found for caller.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch.' })
  async markRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerNotificationsCommandEnvelope<TrainerNotificationItemWireData>> {
    if (!actor) {
      throw new TrainerAccountNotificationsUnauthenticatedException();
    }
    const result = await this.orchestrator.markRead(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
