// RESPONSIBILITY: Exposes CQRS idempotent write endpoint for queueing direct tenant messages (Rules 12, 48, 83, 103, 113).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> Idempotency-Key -> Orchestrator -> ApiSuccess + X-Cache header.

import { Body, Controller, Headers, HttpCode, HttpStatus, Optional, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SuperadminMessageCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-create.dto';
import {
  SuperadminUpdateBookingStatusDto,
  SuperadminUpdateContactStatusDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messaging-center-leads.dto';
import { SuperadminMessageUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-exceptions/superadmin-messaging-center.exceptions';
import { SuperadminMessagingCenterLeadsService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-leads.service';
import { SuperadminMessagingOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-orchestrator.service';

import type { TenantMessageWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Command controller owning POST /api/v1/superadmin/messaging/messages. */
@ApiTags('Superadmin — Messaging Center')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/messaging')
export class SuperadminMessagingCommandController {
  constructor(
    private readonly orchestrator: SuperadminMessagingOrchestratorService,
    @Optional() private readonly leadsService?: SuperadminMessagingCenterLeadsService,
  ) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('public-bookings/:id')
  @ApiParam({ name: 'id' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update triage status on a public booking lead' })
  async updateBookingStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: SuperadminUpdateBookingStatusDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor || !this.leadsService) throw new SuperadminMessageUnauthenticatedException();
    const requestId = getCurrentRequestContext()?.requestId ?? generateUuidV4();
    const result = await this.leadsService.updateBookingStatus(actor.userId, id, dto.status, key ?? altKey, requestId);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('public-contacts/:id')
  @ApiParam({ name: 'id' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update triage status on a public contact inquiry' })
  async updateContactStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: SuperadminUpdateContactStatusDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor || !this.leadsService) throw new SuperadminMessageUnauthenticatedException();
    const requestId = getCurrentRequestContext()?.requestId ?? generateUuidV4();
    const result = await this.leadsService.updateContactStatus(actor.userId, id, dto.status, key ?? altKey, requestId);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Queues a direct platform-to-tenant message idempotently (201 Created, status QUEUED). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post('messages')
  @ApiOperation({ summary: 'Queue a direct tenant message (status QUEUED + outbox event)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Message queued for delivery.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target tenant gym not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch.' })
  async queueMessage(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminMessageCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: TenantMessageWireItem; requestId: string }> {
    if (!actor) throw new SuperadminMessageUnauthenticatedException();
    const result = await this.orchestrator.queueMessage(actor.userId, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
