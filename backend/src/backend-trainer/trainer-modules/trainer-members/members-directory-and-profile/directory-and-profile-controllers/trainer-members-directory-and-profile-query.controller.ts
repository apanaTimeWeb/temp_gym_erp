// RESPONSIBILITY: Thin CQRS-Lite query controller owning all 8 read endpoints for trainer members directory & profile (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController (static routes before :id) -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  TrainerMembersFormatQueryDto,
  TrainerMembersListQueryDto,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-query.dto';
import {
  TrainerBroadcastSummaryResponseDto,
  TrainerMemberAttendanceDayDto,
  TrainerMemberProgressEntryDto,
  TrainerMemberResponseDto,
  TrainerMembersListEnvelopeDto,
  TrainerMembersStatsResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-response.dto';
import { TrainerMembersUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-exceptions/trainer-members-directory-and-profile.exceptions';
import {
  mapBroadcastSummaryToRag,
  mapDietPlansToRag,
  mapMemberAttendanceToRag,
  mapMemberDetailToRag,
  mapMemberProgressToRag,
  mapMembersListToRag,
  mapMembersStatsToRag,
  mapWorkoutPlansToRag,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-mappers/trainer-members-directory-and-profile-rag.mapper';
import { TrainerMembersQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-query.service';

import type {
  TrainerBroadcastSummaryWireData,
  TrainerDietSnapshotWire,
  TrainerMemberAttendanceDayWire,
  TrainerMemberProgressEntryWire,
  TrainerMembersListWireData,
  TrainerMembersPaginatedResult,
  TrainerMembersStatsWireData,
  TrainerMemberWireData,
  TrainerWorkoutSnapshotWire,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller matching FE url_config paths verbatim (static routes ordered before :id). */
@ApiTags('Trainer — Members Directory & Profile')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer')
export class TrainerMembersQueryController {
  constructor(private readonly queryService: TrainerMembersQueryService) {}

  @RagResponse<TrainerMembersListWireData>(mapMembersListToRag)
  @Get('members')
  @ApiOperation({ summary: 'List paginated assigned trainer members' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerMembersListEnvelopeDto })
  async listMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerMembersListQueryDto,
  ): Promise<TrainerMembersPaginatedResult> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.listMembers(actor.userId, query);
  }

  @RagResponse<TrainerMembersStatsWireData>(mapMembersStatsToRag)
  @Get('trainer_members/stats')
  @ApiOperation({ summary: 'Get KPI counts for trainer assigned members' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerMembersStatsResponseDto })
  async getStats(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerMembersFormatQueryDto,
  ): Promise<TrainerMembersStatsWireData> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.getStats(actor.userId);
  }

  @RagResponse<TrainerBroadcastSummaryWireData>(mapBroadcastSummaryToRag)
  @Get('trainer_members/broadcast')
  @ApiOperation({ summary: 'Get broadcast audience counts' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerBroadcastSummaryResponseDto })
  async getBroadcastSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerMembersFormatQueryDto,
  ): Promise<TrainerBroadcastSummaryWireData> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.getBroadcastSummary(actor.userId);
  }

  @RagResponse<{ dietPlans: TrainerDietSnapshotWire[]; total: number }>(mapDietPlansToRag)
  @Get('trainer_members/diet-plans')
  @ApiOperation({ summary: 'List active gym diet plans available for member assignment' })
  async listDietPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerMembersFormatQueryDto,
  ): Promise<{ dietPlans: TrainerDietSnapshotWire[]; total: number }> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.listDietPlans();
  }

  @RagResponse<{ workouts: TrainerWorkoutSnapshotWire[]; total: number }>(mapWorkoutPlansToRag)
  @Get('trainer_members/workout-plans')
  @ApiOperation({ summary: 'List active gym workout plans available for member assignment' })
  async listWorkoutPlans(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: TrainerMembersFormatQueryDto,
  ): Promise<{ workouts: TrainerWorkoutSnapshotWire[]; total: number }> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.listWorkoutPlans();
  }

  @RagResponse<TrainerMemberAttendanceDayWire[]>(mapMemberAttendanceToRag)
  @Get('trainer_members/:id/attendance')
  @ApiOperation({ summary: 'Get monthly attendance calendar for an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerMemberAttendanceDayDto] })
  async getMemberAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() _query: TrainerMembersFormatQueryDto,
  ): Promise<TrainerMemberAttendanceDayWire[]> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.getMemberAttendance(actor.userId, id);
  }

  @RagResponse<TrainerMemberProgressEntryWire[]>(mapMemberProgressToRag)
  @Get('trainer_members/:id/progress')
  @ApiOperation({ summary: 'Get progress entries for an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerMemberProgressEntryDto] })
  async getMemberProgress(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() _query: TrainerMembersFormatQueryDto,
  ): Promise<TrainerMemberProgressEntryWire[]> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.getMemberProgress(actor.userId, id);
  }

  @RagResponse<TrainerMemberWireData>(mapMemberDetailToRag)
  @Get('trainer_members/:id')
  @ApiOperation({ summary: 'Fetch single assigned member profile' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerMemberResponseDto })
  async getMemberDetail(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() _query: TrainerMembersFormatQueryDto,
  ): Promise<TrainerMemberWireData> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    return this.queryService.getMemberDetail(actor.userId, id);
  }
}
