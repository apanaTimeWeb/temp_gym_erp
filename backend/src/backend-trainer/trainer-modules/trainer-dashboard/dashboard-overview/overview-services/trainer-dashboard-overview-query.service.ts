// RESPONSIBILITY: Read-side service orchestrating parallel tenant-scoped dashboard overview slices (Rules 14, 15, 26, 71).
// FLOW: QueryController -> QueryService -> ReadRepository (Promise.all) -> Mapper -> ApiSuccess<T>.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_DASHBOARD_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-constants/trainer-dashboard-overview.constants';
import { resolveDashboardDateWindow } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-domain/trainer-dashboard-overview.domain';
import { TrainerDashboardStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-exceptions/trainer-dashboard-overview.exceptions';
import { mapDashboardStatsToWire } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-mappers/trainer-dashboard-overview.mapper';
import { TrainerDashboardReadRepository } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-repositories/trainer-dashboard-overview-read.repository';

import type { TrainerDashboardStatsQueryDto } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-dto/trainer-dashboard-overview-query.dto';
import type {
  TrainerDashboardSimpleResult,
  TrainerDashboardStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-types/trainer-dashboard-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Aggregates live TENANT_DB slices for the trainer operational overview dashboard. */
@Injectable()
export class TrainerDashboardQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerDashboardReadRepository,
  ) {}

  /** Computes trainer-scoped operational overview stats without fabricating historical data. */
  async getStats(
    actor: AuthenticatedActor,
    query: TrainerDashboardStatsQueryDto,
  ): Promise<TrainerDashboardSimpleResult<TrainerDashboardStatsWire>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerDashboardStaffMissingException();
    const window = resolveDashboardDateWindow(query.range, query.startDate, query.endDate, new Date(), staff.branch_timezone);
    const [shift, sessionCounts, memberCounts, todaysAttendance, upcomingRows, progressRows, planCounts, recentMemberRows] =
      await Promise.all([
        this.readRepo.findShiftForDay(gymId, staff.id, window.todayDow),
        this.readRepo.findSessionCounts(gymId, branchId, staff.id, window.today, window.startDate, window.endDate),
        this.readRepo.countAssignedMembersAndPendingPlans(gymId, branchId, staff.id, window.today),
        this.readRepo.countTodaysMemberAttendance(gymId, branchId, staff.id, window.today),
        this.readRepo.findUpcomingSessions(gymId, branchId, staff.id),
        this.readRepo.findRecentProgress(gymId, branchId, staff.id),
        this.readRepo.findMembersByPlan(gymId, branchId, staff.id),
        this.readRepo.findRecentMembers(gymId, branchId, staff.id),
      ]);
    return {
      data: mapDashboardStatsToWire({
        staff,
        shift,
        sessionCounts,
        myMembersCount: memberCounts.myMembersCount,
        todaysAttendance,
        pendingWorkoutPlans: memberCounts.pendingWorkoutPlans,
        upcomingRows,
        progressRows,
        planCounts,
        recentMemberRows,
      }),
      message: TRAINER_DASHBOARD_MESSAGES.STATS_FETCHED,
    };
  }
}
