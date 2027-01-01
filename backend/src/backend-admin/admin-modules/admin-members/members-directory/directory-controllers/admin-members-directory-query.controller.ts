// RESPONSIBILITY: Thin read-only HTTP controller for Admin Members Directory (4 GET endpoints; zero mutations — forbidden.md §1).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown (?format=rag).

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminMembersDetailQueryDto,
  AdminMembersFilterQueryDto,
  AdminMembersListQueryDto,
  AdminMembersSummaryQueryDto,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory-query.dto';
import {
  AdminMemberResponseDto,
  AdminMembersSummaryResponseDto,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory-response.dto';
import { MembersDirUnauthenticatedException } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions';
import {
  mapMemberDetailToRag,
  mapMembersExportToRag,
  mapMembersListToRag,
  mapMembersSummaryToRag,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory-rag.mapper';
import { AdminMembersDirectoryQueryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory-query.service';

import type {
  AdminMembersListResult,
  AdminMembersSummaryWire,
  AdminMemberWire,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Strictly read-only query controller (static routes registered before `:id`). */
@ApiTags('Admin — Members Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/members')
export class AdminMembersDirectoryQueryController {
  constructor(private readonly queryService: AdminMembersDirectoryQueryService) {}

  /** Aggregates live KPI counters scoped to authenticated gym and optional branch. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AdminMembersSummaryWire>(mapMembersSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Fetch member directory summary KPIs (read-only)' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminMembersSummaryResponseDto, description: 'Summary loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  async fetchSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminMembersSummaryQueryDto,
  ): Promise<AdminMembersSummaryWire> {
    if (!actor) throw new MembersDirUnauthenticatedException();
    return this.queryService.fetchSummary(query);
  }

  /** Lists paginated members with server-side filters, sort, masked contact PII, and PaginationMeta. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AdminMemberWire[]>(mapMembersListToRag)
  @Get('list')
  @ApiOperation({ summary: 'List paginated gym members with masked PII and PaginationMeta' })
  @ApiResponse({ status: HttpStatus.OK, type: [AdminMemberResponseDto], description: 'Member directory loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or date range.' })
  async fetchMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminMembersListQueryDto,
  ): Promise<AdminMembersListResult> {
    if (!actor) throw new MembersDirUnauthenticatedException();
    return this.queryService.fetchMembers(query);
  }

  /** Exports filtered members as formula-safe 7-column non-PII CSV wrapped in ApiSuccess<string>. */
  @RateLimitTier(RATE_LIMIT_TIERS.EXPORT)
  @RagResponse<string>(mapMembersExportToRag)
  @Get('export')
  @ApiOperation({ summary: 'Export filtered non-PII members CSV (audit logged, capped at 5,000 rows)' })
  @ApiResponse({ status: HttpStatus.OK, schema: { type: 'string' }, description: 'CSV export payload.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or export row limit exceeded.' })
  async exportMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminMembersFilterQueryDto,
  ): Promise<string> {
    if (!actor) throw new MembersDirUnauthenticatedException();
    return this.queryService.exportMembers(actor, query);
  }

  /** Fetches single member profile detail (declared last so static routes win). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AdminMemberWire>(mapMemberDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Member UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Fetch single member profile drawer detail (Aadhaar masked)' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminMemberResponseDto, description: 'Member profile loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found.' })
  async fetchMemberById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: AdminMembersDetailQueryDto,
  ): Promise<AdminMemberWire> {
    if (!actor) throw new MembersDirUnauthenticatedException();
    return this.queryService.fetchMemberById(id);
  }
}
