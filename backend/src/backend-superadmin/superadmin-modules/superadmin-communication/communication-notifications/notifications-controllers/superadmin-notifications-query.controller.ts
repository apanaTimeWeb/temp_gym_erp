// RESPONSIBILITY: Exposes CQRS read endpoint for per-user platform notifications matching FE url_config.ts 1:1 (Rules 12, 48, 83, 94, 111, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryService -> ResponseInterceptor.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminNotificationsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-dto/superadmin-notifications-list-query.dto';
import { SuperadminNotificationUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-exceptions/superadmin-notifications.exceptions';
import { mapNotificationsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-mappers/superadmin-notifications-rag.mapper';
import { SuperadminNotificationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-services/superadmin-notifications-query.service';

import type { NotificationWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning GET /api/v1/superadmin/messaging/notifications. */
@ApiTags('Superadmin — Notifications')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/messaging/notifications')
export class SuperadminNotificationsQueryController {
  constructor(private readonly queryService: SuperadminNotificationsQueryService) {}

  /** Returns authenticated Superadmin's non-deleted notifications (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<NotificationWireItem[]>(mapNotificationsToRag)
  @Get()
  @ApiOperation({ summary: 'List authenticated Superadmin notifications (user-scoped)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notifications loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listNotifications(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminNotificationsListQueryDto,
  ): Promise<{ data: NotificationWireItem[]; meta: PaginationMeta; message: string }> {
    if (!actor) throw new SuperadminNotificationUnauthenticatedException();
    return this.queryService.listNotifications(actor.userId, query);
  }
}
