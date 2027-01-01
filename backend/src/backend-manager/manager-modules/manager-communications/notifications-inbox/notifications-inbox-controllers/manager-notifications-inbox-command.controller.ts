// RESPONSIBILITY: Thin command HTTP controller owning mark-read, mark-all-read, and soft-delete mutations (Rules 9, 44, 48, 83, 103, 111).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<null>.

import { Controller, Delete, Headers, HttpStatus, Param, Patch, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { NotifsInboxUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-exceptions/manager-notifications-inbox.exceptions';
import { ManagerNotifsInboxOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-services/manager-notifications-inbox-orchestrator.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 3 inbox mutations (read-all declared before :id/read). */
@ApiTags('Manager — Notifications Inbox')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/notifications')
export class ManagerNotifsInboxCommandController {
  constructor(private readonly orchestrator: ManagerNotifsInboxOrchestratorService) {}

  /** Marks all unread notifications owned by caller as read. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('read-all')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Mark all notifications as read for authenticated manager' })
  @ApiResponse({ status: HttpStatus.OK, description: 'All notifications marked as read.' })
  async markAllRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new NotifsInboxUnauthenticatedException();
    const result = await this.orchestrator.markAllRead(actor, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Marks a single recipient-owned notification as read. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id/read')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Notification UUID owned by authenticated manager.' })
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification marked as read.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found for caller.' })
  async markRead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new NotifsInboxUnauthenticatedException();
    const result = await this.orchestrator.markRead(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes (dismisses) a single recipient-owned notification (Rule 111). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Notification UUID to soft-delete.' })
  @ApiOperation({ summary: 'Soft-delete a notification from manager inbox' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification dismissed.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found for caller.' })
  async deleteNotification(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new NotifsInboxUnauthenticatedException();
    const result = await this.orchestrator.deleteNotification(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
