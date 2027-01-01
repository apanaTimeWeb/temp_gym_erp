// RESPONSIBILITY: CQRS read controller for GET /api/v1/superadmin/tickets and /:id (Rules 12, 44, 48, 83, 117).
// FLOW: HTTP GET -> RolesGuard(SUPERADMIN) -> QueryService -> ApiSuccess + meta / RAG markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminTicketsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-dto/superadmin-support-tickets.dto';
import { SuperadminSupportUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-exceptions/superadmin-support-tickets.exceptions';
import {
  mapTicketDetailToRag,
  mapTicketsListToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-mappers/superadmin-support-tickets-rag.mapper';
import { SuperadminSupportTicketsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-query.service';

import type {
  SupportTicketsPaginationMeta,
  SupportTicketWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-types/superadmin-support-tickets.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller serving paginated support tickets and full ticket detail threads. */
@ApiTags('Superadmin — Support Tickets')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/tickets')
export class SuperadminSupportTicketsQueryController {
  constructor(private readonly queryService: SuperadminSupportTicketsQueryService) {}

  /** Returns paginated active support tickets matching search, status, and priority filters. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapTicketsListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated support tickets' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tickets loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async listTickets(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminTicketsListQueryDto,
  ): Promise<{ data: SupportTicketWire[]; meta: SupportTicketsPaginationMeta }> {
    if (!actor) throw new SuperadminSupportUnauthenticatedException();
    const { items, meta } = await this.queryService.listTickets(query);
    return { data: items, meta };
  }

  /** Returns single ticket detail including chronological messages. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapTicketDetailToRag)
  @Get(':id')
  @ApiOperation({ summary: 'Get support ticket detail with conversation messages' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket loaded.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found.' })
  async getTicketById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SupportTicketWire> {
    if (!actor) throw new SuperadminSupportUnauthenticatedException();
    return this.queryService.getTicketById(id);
  }
}
