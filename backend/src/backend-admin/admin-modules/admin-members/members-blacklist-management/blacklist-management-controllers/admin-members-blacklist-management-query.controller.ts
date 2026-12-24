// RESPONSIBILITY: Thin read-only HTTP controller for blacklist list and KPI endpoints with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminBlacklistKpisQueryDto,
  AdminBlacklistListQueryDto,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-dto/admin-members-blacklist-management-query.dto';
import {
  BlacklistedMemberResponseDto,
  BlacklistKpiResponseDto,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-dto/admin-members-blacklist-management-response.dto';
import { BlacklistUnauthenticatedException } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-exceptions/admin-members-blacklist-management.exceptions';
import {
  mapBlacklistKpisToRag,
  mapBlacklistListToRag,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-mappers/admin-members-blacklist-management-rag.mapper';
import { AdminMembersBlacklistManagementQueryService } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-services/admin-members-blacklist-management-query.service';

import type {
  BlacklistedMemberWire,
  BlacklistKpiWire,
  BlacklistListResult,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller (static `/kpis` declared before root list). */
@ApiTags('Admin — Member Blacklist')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/blacklist')
export class AdminMembersBlacklistManagementQueryController {
  constructor(private readonly queryService: AdminMembersBlacklistManagementQueryService) {}

  /** Returns blacklist KPI counters in tenant business_timezone (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<BlacklistKpiWire>(mapBlacklistKpisToRag)
  @Get('kpis')
  @ApiOperation({ summary: 'Fetch member blacklist KPI counters' })
  @ApiResponse({ status: HttpStatus.OK, type: BlacklistKpiResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  async fetchKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminBlacklistKpisQueryDto,
  ): Promise<BlacklistKpiWire> {
    if (!actor) throw new BlacklistUnauthenticatedException();
    return this.queryService.fetchKpis();
  }

  /** Lists paginated blacklist entries with masked PII (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<BlacklistedMemberWire[]>(mapBlacklistListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated member blacklist entries' })
  @ApiResponse({ status: HttpStatus.OK, type: [BlacklistedMemberResponseDto] })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter parameters.' })
  async fetchBlacklist(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminBlacklistListQueryDto,
  ): Promise<BlacklistListResult> {
    if (!actor) throw new BlacklistUnauthenticatedException();
    return this.queryService.fetchBlacklist(query);
  }
}
