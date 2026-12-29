// RESPONSIBILITY: Thin command controller for PATCH /read-all and /:id/read enforcing Rule 103 UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess.

import { Controller, Headers, HttpStatus, Param, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminNotificationResponseDto } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-dto/admin-communication-notifications-center-response.dto';
import { NotificationsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-exceptions/admin-communication-notifications-center.exceptions';
import { AdminCommNotifsOrchestratorService } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-services/admin-communication-notifications-center-orchestrator.service';

import type {
  NotificationReadAllResult,
  NotificationSingleResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller placing static `read-all` before parameterized `:id/read`. */
@ApiTags('Admin — Communication Notifications')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/notifications')
export class AdminCommNotifsCommandController {
  constructor(private readonly orchestrator: AdminCommNotifsOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('read-all')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Mark all unread notifications as read for caller user and gym (data: null)' })
  @ApiResponse({ status: HttpStatus.OK })
  async markAllRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<NotificationReadAllResult> {
    if (!actor) throw new NotificationsUnauthenticatedException();
    const result = await this.orchestrator.markAllRead(actor, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/read')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Mark a single notification as read for caller user and gym' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminNotificationResponseDto })
  async markRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<NotificationSingleResult> {
    if (!actor) throw new NotificationsUnauthenticatedException();
    const result = await this.orchestrator.markRead(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
