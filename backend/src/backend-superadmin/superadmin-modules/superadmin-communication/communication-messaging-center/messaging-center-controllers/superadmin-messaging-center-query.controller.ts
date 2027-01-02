// RESPONSIBILITY: Exposes CQRS read endpoints for Messaging Center matching FE url_config.ts 1:1 (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> QueryService -> ResponseInterceptor.

import { Controller, Get, HttpStatus, Optional, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminMessagesListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-list-query.dto';
import { SuperadminMessageUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-exceptions/superadmin-messaging-center.exceptions';
import { mapMessagesToRag } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-mappers/superadmin-messaging-center-rag.mapper';
import { SuperadminMessagingCenterLeadsService, type PublicBookingLeadWire, type PublicContactLeadWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-leads.service';
import { SuperadminMessagingQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-query.service';

import type {
  MessagingTenantWireItem,
  TenantMessageWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning GET routes under /api/v1/superadmin/messaging. */
@ApiTags('Superadmin — Messaging Center')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/messaging')
export class SuperadminMessagingQueryController {
  constructor(
    private readonly queryService: SuperadminMessagingQueryService,
    @Optional() private readonly leadsService?: SuperadminMessagingCenterLeadsService,
  ) {}

  /** Returns public landing demo booking requests stored in MASTER_DB.public_bookings. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('public-bookings')
  @ApiOperation({ summary: 'List public landing demo booking inquiries' })
  async listPublicBookings(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query('status') status?: string,
  ): Promise<PublicBookingLeadWire[]> {
    if (!actor) throw new SuperadminMessageUnauthenticatedException();
    return this.leadsService ? this.leadsService.listPublicBookings(status) : [];
  }

  /** Returns public landing contact inquiries stored in MASTER_DB.public_contacts. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('public-contacts')
  @ApiOperation({ summary: 'List public landing contact form inquiries' })
  async listPublicContacts(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query('status') status?: string,
  ): Promise<PublicContactLeadWire[]> {
    if (!actor) throw new SuperadminMessageUnauthenticatedException();
    return this.leadsService ? this.leadsService.listPublicContacts(status) : [];
  }

  /** Returns filtered, paginated direct tenant messages (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<TenantMessageWireItem[]>(mapMessagesToRag)
  @Get('messages')
  @ApiOperation({ summary: 'List direct platform-to-tenant messages with search and filters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Messages loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listMessages(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminMessagesListQueryDto,
  ): Promise<{ data: TenantMessageWireItem[]; meta: PaginationMeta; message: string }> {
    if (!actor) throw new SuperadminMessageUnauthenticatedException();
    return this.queryService.listMessages(query);
  }

  /** Returns bounded PII-free list of active gyms for the compose recipient selector. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('tenants')
  @ApiOperation({ summary: 'List active tenant gyms (PII-free) for Messaging Center compose' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Messaging tenants loaded.' })
  async listTenants(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<MessagingTenantWireItem[]> {
    if (!actor) throw new SuperadminMessageUnauthenticatedException();
    return this.queryService.listTenants();
  }
}
