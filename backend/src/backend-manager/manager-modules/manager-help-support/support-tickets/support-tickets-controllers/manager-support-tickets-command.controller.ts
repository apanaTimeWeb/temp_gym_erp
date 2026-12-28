// RESPONSIBILITY: Thin command HTTP controller for support ticket create, reply, update, and soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  SupportTicketDeleteResponseDto,
  SupportTicketResponseDto,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-dto/manager-support-tickets-response.dto';
import {
  CreateSupportTicketDto,
  ReplySupportTicketDto,
  UpdateSupportTicketDto,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-dto/manager-support-tickets-write.dto';
import { SupportTicketUnauthenticatedException } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-exceptions/manager-support-tickets.exceptions';
import { ManagerSupportTicketsOrchestratorService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-orchestrator.service';

import type {
  SupportTicketDeleteResultWire,
  SupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 4 support ticket mutations. */
@ApiTags('Manager — Support Tickets')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/support-tickets')
export class ManagerSupportTicketsCommandController {
  constructor(private readonly orchestrator: ManagerSupportTicketsOrchestratorService) {}

  /** Raises a new internal support ticket to Admin/Superadmin. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Raise a new support ticket' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SupportTicketResponseDto })
  async createTicket(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateSupportTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: SupportTicketWire; requestId: string }> {
    if (!actor) throw new SupportTicketUnauthenticatedException();
    const result = await this.orchestrator.createTicket(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Appends a manager reply to an open/in-progress/resolved support ticket thread. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post(':id/reply')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Support ticket UUID to append a reply to.' })
  @ApiOperation({ summary: 'Send a reply message on a support ticket' })
  @ApiResponse({ status: HttpStatus.OK, type: SupportTicketResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Ticket is closed or thread limit reached.' })
  async replyToTicket(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: ReplySupportTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: SupportTicketWire; requestId: string }> {
    if (!actor) throw new SupportTicketUnauthenticatedException();
    const result = await this.orchestrator.replyToTicket(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an active support ticket. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Support ticket UUID to update.' })
  @ApiOperation({ summary: 'Update an active support ticket' })
  @ApiResponse({ status: HttpStatus.OK, type: SupportTicketResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Ticket is closed.' })
  async updateTicket(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: SupportTicketWire; requestId: string }> {
    if (!actor) throw new SupportTicketUnauthenticatedException();
    const result = await this.orchestrator.updateTicket(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes a support ticket strictly scoped to caller branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Support ticket UUID to soft-delete.' })
  @ApiOperation({ summary: 'Soft-delete a support ticket' })
  @ApiResponse({ status: HttpStatus.OK, type: SupportTicketDeleteResponseDto })
  async deleteTicket(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: SupportTicketDeleteResultWire; requestId: string }> {
    if (!actor) throw new SupportTicketUnauthenticatedException();
    const result = await this.orchestrator.deleteTicket(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
