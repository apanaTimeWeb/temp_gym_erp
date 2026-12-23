// RESPONSIBILITY: Exposes CQRS read endpoints for platform broadcasts matching FE url_config.ts 1:1 (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> static routes -> QueryService -> ResponseInterceptor.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminBroadcastsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-list-query.dto';
import { SuperadminBroadcastUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';
import { mapBroadcastsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns-rag.mapper';
import { SuperadminBroadcastsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-query.service';

import type {
  BroadcastRecipientCountWireItem,
  BroadcastTenantWireItem,
  BroadcastWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning GET routes under /api/v1/superadmin/broadcasts. */
@ApiTags('Superadmin — Broadcasts & Campaigns')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/broadcasts')
export class SuperadminBroadcastsQueryController {
  constructor(private readonly queryService: SuperadminBroadcastsQueryService) {}

  /** Returns filtered, paginated platform broadcasts (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<BroadcastWireItem[]>(mapBroadcastsToRag)
  @Get()
  @ApiOperation({ summary: 'List platform broadcast campaigns with search and status filters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Broadcasts loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listBroadcasts(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminBroadcastsListQueryDto,
  ): Promise<{ data: BroadcastWireItem[]; meta: PaginationMeta; message: string }> {
    if (!actor) throw new SuperadminBroadcastUnauthenticatedException();
    return this.queryService.listBroadcasts(query);
  }

  /** Static route returning minimal PII-free list of active tenant gyms for targeting. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('tenants')
  @ApiOperation({ summary: 'List active tenant gyms (PII-free) for broadcast targeting' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant picker list loaded.' })
  async listTenants(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<BroadcastTenantWireItem[]> {
    if (!actor) throw new SuperadminBroadcastUnauthenticatedException();
    return this.queryService.listTenants();
  }

  /** Static route returning real active tenant count eligible for unscoped broadcasts. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('recipient-count')
  @ApiOperation({ summary: 'Count active tenant gyms eligible for broadcasts' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Recipient count loaded.' })
  async getRecipientCount(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<BroadcastRecipientCountWireItem> {
    if (!actor) throw new SuperadminBroadcastUnauthenticatedException();
    return this.queryService.getRecipientCount();
  }
}
