// RESPONSIBILITY: Thin read-only HTTP controller owning all 10 GET endpoints under /api/v1/manager/members (Rules 9, 48, 83, 117).
// FLOW: Static routes declared strictly BEFORE /:id to prevent route shadowing.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { MANAGER_MEMBERS_MESSAGES } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';
import {
  MembersFormatQueryDto,
  MembersListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-query.dto';
import {
  ManagerMemberResponseDto,
  ManagerMemberStatsResponseDto,
  ManagerMembersListResponseDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-response.dto';
import { MembersDirectoryUnauthenticatedException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions';
import {
  mapMemberDetailToRag,
  mapMembersListToRag,
  mapMemberStatsToRag,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper';
import { ManagerMembersDirectoryPhotoService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-photo.service';
import { ManagerMembersDirectoryQueryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-query.service';

import type {
  AttendanceSnapshotWire,
  DietPlanSnapshotWire,
  MemberListQueryResult,
  MemberStatsWireData,
  MemberWireData,
  PaymentSnapshotWire,
  PlanSnapshotWire,
  WorkoutSnapshotWire,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Read-only query controller owning all 10 member directory GET routes. */
@ApiTags('Manager — Members Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/members')
export class ManagerMembersDirectoryQueryController {
  constructor(
    private readonly queryService: ManagerMembersDirectoryQueryService,
    private readonly photoService: ManagerMembersDirectoryPhotoService,
  ) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get(':id/photo')
  @ApiOperation({ summary: 'Stream authenticated member profile photo' })
  async fetchMemberPhoto(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query('key') key: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    const { buffer, mimeType } = await this.photoService.getMemberPhoto(id, key);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('Content-Length', String(buffer.length));
    res.status(HttpStatus.OK).send(buffer);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ members: MemberWireData[]; total: number }>(mapMembersListToRag)
  @Get()
  @ApiOperation({ summary: 'List branch members with filters, sorting, and pagination' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerMembersListResponseDto })
  async listMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: MembersListQueryDto,
  ): Promise<MemberListQueryResult & { message: string }> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return { ...(await this.queryService.listMembers(query)), message: MANAGER_MEMBERS_MESSAGES.LIST_FETCHED };
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<MemberStatsWireData>(mapMemberStatsToRag)
  @Get('stats')
  @ApiOperation({ summary: 'Fetch branch member KPI stats' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerMemberStatsResponseDto })
  async fetchStats(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<MemberStatsWireData> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getStats();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ members: MemberWireData[]; total: number }>(mapMembersListToRag)
  @Get('export')
  @ApiOperation({ summary: 'Paginated members export (limit up to 1000)' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerMembersListResponseDto })
  async exportMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: MembersListQueryDto,
  ): Promise<{ data: { members: MemberWireData[]; total: number }; meta: MemberListQueryResult['meta']; message: string }> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    const res = await this.queryService.listMembers(query);
    return { data: { members: res.data.members, total: res.data.total }, meta: res.meta, message: MANAGER_MEMBERS_MESSAGES.EXPORT_FETCHED };
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('plans')
  @ApiOperation({ summary: 'List active membership plan snapshots' })
  async fetchPlans(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<PlanSnapshotWire[]> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getPlans();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('trainers')
  @ApiOperation({ summary: 'List active branch trainers' })
  async fetchTrainers(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<{ staff: Array<{ id: string; name: string; role: string }> }> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getTrainers();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('diet-plans')
  @ApiOperation({ summary: 'List active diet plan snapshots' })
  async fetchDietPlans(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<DietPlanSnapshotWire[]> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getDietPlans();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('workouts')
  @ApiOperation({ summary: 'List active workout plan snapshots' })
  async fetchWorkouts(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<WorkoutSnapshotWire[]> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getWorkouts();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get(':id/attendance')
  @ApiOperation({ summary: 'Fetch member attendance history' })
  async fetchMemberAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<AttendanceSnapshotWire[]> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getMemberAttendance(id);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get(':id/payments')
  @ApiOperation({ summary: 'Fetch member payment history' })
  async fetchMemberPayments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<PaymentSnapshotWire[]> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getMemberPayments(id);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<MemberWireData>(mapMemberDetailToRag)
  @Get(':id')
  @ApiOperation({ summary: 'Fetch populated member profile by UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerMemberResponseDto })
  async fetchMemberById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() _query: MembersFormatQueryDto,
  ): Promise<MemberWireData> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return this.queryService.getMemberById(id);
  }
}
