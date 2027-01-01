// RESPONSIBILITY: Thin read-only HTTP controller owning notifications list and KPIs with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  NotifsInboxFormatQueryDto,
  NotifsInboxListQueryDto,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-dto/manager-notifications-inbox-query.dto';
import {
  NotifInboxKpiResponseDto,
  NotifInboxListResponseDto,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-dto/manager-notifications-inbox-response.dto';
import { NotifsInboxUnauthenticatedException } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-exceptions/manager-notifications-inbox.exceptions';
import {
  mapNotifsInboxKpisToRag,
  mapNotifsInboxListToRag,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-mappers/manager-notifications-inbox-rag.mapper';
import { ManagerNotifsInboxQueryService } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-services/manager-notifications-inbox-query.service';

import type {
  NotifInboxKpiWire,
  NotifInboxListPayload,
  NotifInboxListServiceResult,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/manager/notifications and /kpis 1:1. */
@ApiTags('Manager — Notifications Inbox')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/notifications')
export class ManagerNotifsInboxQueryController {
  constructor(private readonly queryService: ManagerNotifsInboxQueryService) {}

  /** Lists paginated recipient-scoped notifications returning { notifications, total } + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<NotifInboxListPayload>(mapNotifsInboxListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated notifications for authenticated manager' })
  @ApiResponse({ status: HttpStatus.OK, type: NotifInboxListResponseDto })
  async fetchNotifications(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: NotifsInboxListQueryDto,
  ): Promise<NotifInboxListServiceResult> {
    if (!actor) throw new NotifsInboxUnauthenticatedException();
    return this.queryService.findNotifications(actor.userId, query);
  }

  /** Fetches recipient-scoped notification KPIs (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<NotifInboxKpiWire>(mapNotifsInboxKpisToRag)
  @Get('kpis')
  @ApiOperation({ summary: 'Fetch notification inbox KPI counts for authenticated manager' })
  @ApiResponse({ status: HttpStatus.OK, type: NotifInboxKpiResponseDto })
  async fetchKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: NotifsInboxFormatQueryDto,
  ): Promise<NotifInboxKpiWire> {
    if (!actor) throw new NotifsInboxUnauthenticatedException();
    return this.queryService.getKpis(actor.userId);
  }
}
