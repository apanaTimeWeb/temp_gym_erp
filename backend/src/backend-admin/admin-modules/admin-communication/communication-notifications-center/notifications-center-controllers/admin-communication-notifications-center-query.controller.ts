// RESPONSIBILITY: Thin read-only HTTP controller for GET /api/v1/admin/notifications with RAG projection (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminNotificationsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-dto/admin-communication-notifications-center-query.dto';
import { AdminNotificationResponseDto } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-dto/admin-communication-notifications-center-response.dto';
import { NotificationsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-exceptions/admin-communication-notifications-center.exceptions';
import { mapNotificationsToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-mappers/admin-communication-notifications-center-rag.mapper';
import { AdminCommNotifsQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-services/admin-communication-notifications-center-query.service';

import type {
  NotificationItemDto,
  NotificationListResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning strictly `GET /api/v1/admin/notifications`. */
@ApiTags('Admin — Communication Notifications')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/notifications')
export class AdminCommNotifsQueryController {
  constructor(private readonly queryService: AdminCommNotifsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<NotificationItemDto[]>(mapNotificationsToRag)
  @Get()
  @ApiOperation({ summary: 'List authenticated admin notifications scoped strictly to caller user and gym' })
  @ApiResponse({ status: HttpStatus.OK, type: [AdminNotificationResponseDto] })
  async fetchNotifications(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminNotificationsQueryDto,
  ): Promise<NotificationListResult> {
    if (!actor) throw new NotificationsUnauthenticatedException();
    return this.queryService.fetchNotifications(actor, query);
  }
}
