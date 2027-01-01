// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /api/v1/trainer/notifications with RAG projection (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess + PaginationMeta or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerAccountNotificationsQueryDto } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-dto/trainer-account-notifications-query.dto';
import { TrainerNotificationsListEnvelopeDto } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-dto/trainer-account-notifications-response.dto';
import { TrainerAccountNotificationsUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-exceptions/trainer-account-notifications.exceptions';
import { mapNotificationsListToRag } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-mappers/trainer-account-notifications-rag.mapper';
import { TrainerAccountNotificationsQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-query.service';

import type {
  TrainerNotificationsListWireData,
  TrainerNotificationsPaginatedResult,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/trainer/notifications 1:1 with FE url_config. */
@ApiTags('Trainer — Account Notifications')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@Controller('trainer')
export class TrainerAccountNotificationsQueryController {
  constructor(private readonly queryService: TrainerAccountNotificationsQueryService) {}

  /** Fetches paginated trainer notifications (`?format=rag` emits Markdown summary). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<TrainerNotificationsListWireData>(mapNotificationsListToRag)
  @Get('notifications')
  @ApiOperation({ summary: 'List paginated notifications for authenticated trainer' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerNotificationsListEnvelopeDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid pagination or filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'TRAINER role and tenant scope required.' })
  async listNotifications(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerAccountNotificationsQueryDto,
  ): Promise<TrainerNotificationsPaginatedResult> {
    if (!actor) {
      throw new TrainerAccountNotificationsUnauthenticatedException();
    }
    return this.queryService.listNotifications(actor.userId, query);
  }
}
