// RESPONSIBILITY: Exposes CQRS idempotent write endpoints for notifications with static read-all declared BEFORE :id/read (Rules 12, 48, 83, 103, 111).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> Idempotency-Key -> Orchestrator -> ApiSuccess + X-Cache header.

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

import { SuperadminNotificationUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-exceptions/superadmin-notifications.exceptions';
import { SuperadminNotificationsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-services/superadmin-notifications-orchestrator.service';

import type { NotificationWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Command controller owning PATCH read-all and PATCH :id/read under /api/v1/superadmin/messaging/notifications. */
@ApiTags('Superadmin — Notifications')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/messaging/notifications')
export class SuperadminNotificationsCommandController {
  constructor(private readonly orchestrator: SuperadminNotificationsOrchestratorService) {}

  /** Static route MUST remain declared before :id/read to prevent route shadowing. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all unread notifications read for authenticated Superadmin' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notifications marked as read.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch.' })
  async markAllRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: NotificationWireItem[]; requestId: string }> {
    if (!actor) throw new SuperadminNotificationUnauthenticatedException();
    const result = await this.orchestrator.markAllRead(actor.userId, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Marks a single notification owned by the authenticated actor as read (404 on cross-user/missing). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark one notification read for authenticated Superadmin' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification marked as read.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch.' })
  async markRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: NotificationWireItem; requestId: string }> {
    if (!actor) throw new SuperadminNotificationUnauthenticatedException();
    const result = await this.orchestrator.markRead(actor.userId, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
