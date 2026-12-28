// RESPONSIBILITY: Thin read-only HTTP controller for support tickets list, stats, and detail with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ManagerSupportTicketsFormatQueryDto,
  ManagerSupportTicketsListQueryDto,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-dto/manager-support-tickets-query.dto';
import {
  SupportTicketKpisResponseDto,
  SupportTicketResponseDto,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-dto/manager-support-tickets-response.dto';
import { SupportTicketUnauthenticatedException } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-exceptions/manager-support-tickets.exceptions';
import {
  mapSupportTicketDetailToRag,
  mapSupportTicketStatsToRag,
  mapSupportTicketsListToRag,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-mappers/manager-support-tickets-rag.mapper';
import { ManagerSupportTicketsQueryService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-query.service';

import type {
  SupportTicketKpisWire,
  SupportTicketListServiceResult,
  SupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static `/stats` declared strictly BEFORE `/:id`). */
@ApiTags('Manager — Support Tickets')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/support-tickets')
export class ManagerSupportTicketsQueryController {
  constructor(private readonly queryService: ManagerSupportTicketsQueryService) {}

  /** Returns branch-scoped support ticket KPI counters (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SupportTicketKpisWire>(mapSupportTicketStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch support ticket queue KPI statistics' })
  @ApiResponse({ status: HttpStatus.OK, type: SupportTicketKpisResponseDto })
  async fetchSupportTicketStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: ManagerSupportTicketsFormatQueryDto,
  ): Promise<SupportTicketKpisWire> {
    if (!actor) throw new SupportTicketUnauthenticatedException();
    return this.queryService.fetchStats();
  }

  /** Lists paginated, filtered, and sorted branch support tickets returning SupportTicket[] + PaginationMeta (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SupportTicketWire[]>(mapSupportTicketsListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated branch support tickets' })
  @ApiResponse({ status: HttpStatus.OK, type: [SupportTicketResponseDto] })
  async fetchSupportTickets(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ManagerSupportTicketsListQueryDto,
  ): Promise<SupportTicketListServiceResult> {
    if (!actor) throw new SupportTicketUnauthenticatedException();
    return this.queryService.findAllTickets(query);
  }

  /** Fetches a single support ticket with full conversation thread (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SupportTicketWire>(mapSupportTicketDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Support ticket UUID scoped to caller gymId and branchId.' })
  @ApiOperation({ summary: 'Fetch support ticket details and thread by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: SupportTicketResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Support ticket not found.' })
  async fetchSupportTicketById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: ManagerSupportTicketsFormatQueryDto,
  ): Promise<SupportTicketWire> {
    if (!actor) throw new SupportTicketUnauthenticatedException();
    return this.queryService.findTicketByIdOrThrow(id);
  }
}
