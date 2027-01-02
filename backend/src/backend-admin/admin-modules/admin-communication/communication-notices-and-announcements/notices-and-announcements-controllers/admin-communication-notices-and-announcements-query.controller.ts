// RESPONSIBILITY: Thin read-only HTTP controller for GET /api/v1/admin/announcements and /kpis with RAG projections (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminAnnouncementsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-dto/admin-communication-notices-and-announcements-query.dto';
import {
  AnnouncementKpiResponseDto,
  AnnouncementResponseDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-dto/admin-communication-notices-and-announcements-response.dto';
import { AnnouncementsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-exceptions/admin-communication-notices-and-announcements.exceptions';
import { mapAnnouncementsToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-mappers/admin-communication-notices-and-announcements-rag.mapper';
import { AdminCommNoticesQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-services/admin-communication-notices-and-announcements-query.service';

import type {
  AnnouncementItemDto,
  AnnouncementKpiResult,
  AnnouncementListResult,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller owning strictly GET routes under `/api/v1/admin/announcements`. */
@ApiTags('Admin — Communication Announcements')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/announcements')
export class AdminCommNoticesQueryController {
  constructor(private readonly queryService: AdminCommNoticesQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AnnouncementItemDto[]>(mapAnnouncementsToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated gym announcements pinned-first' })
  @ApiResponse({ status: HttpStatus.OK, type: [AnnouncementResponseDto] })
  async fetchAnnouncements(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminAnnouncementsQueryDto,
  ): Promise<AnnouncementListResult> {
    if (!actor) throw new AnnouncementsUnauthenticatedException();
    return this.queryService.fetchAnnouncements(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('kpis')
  @ApiOperation({ summary: 'Fetch real announcement KPI counts for caller gym' })
  @ApiResponse({ status: HttpStatus.OK, type: AnnouncementKpiResponseDto })
  async fetchKpis(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<AnnouncementKpiResult> {
    if (!actor) throw new AnnouncementsUnauthenticatedException();
    return this.queryService.fetchKpis();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('branches')
  @ApiOperation({ summary: 'Fetch active branches for caller gym to target announcements' })
  async fetchBranches(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<{ success: true; message: string; data: Array<{ id: string; name: string }>; requestId: string }> {
    if (!actor) throw new AnnouncementsUnauthenticatedException();
    return this.queryService.fetchBranchOptions();
  }
}
