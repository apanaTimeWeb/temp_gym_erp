// RESPONSIBILITY: Coordinates read-only queries for trainer assigned members, stats, plans, attendance, progress, and broadcast summary (Rules 0G, 17, 46, 94).
// FLOW: QueryController -> QueryService -> ReadRepository / PlansRepository -> Mapper -> Wire DTOs.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_MEMBERS_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';
import {
  TrainerMembersMemberNotFoundException,
  TrainerMembersTrainerNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-exceptions/trainer-members-directory-and-profile.exceptions';
import { TrainerMembersMapper } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-mappers/trainer-members-directory-and-profile.mapper';
import { TrainerMembersPlansRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-plans.repository';
import { TrainerMembersReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-read.repository';

import type { TrainerMembersListQueryDto } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-query.dto';
import type {
  TrainerBroadcastSummaryWireData,
  TrainerDietSnapshotWire,
  TrainerMemberAttendanceDayWire,
  TrainerMemberProgressEntryWire,
  TrainerMembersPaginatedResult,
  TrainerMembersStatsWireData,
  TrainerMemberWireData,
  TrainerWorkoutSnapshotWire,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';

/** Read-only query service enforcing trainer roster authorization on every call. */
@Injectable()
export class TrainerMembersQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerMembersReadRepository,
    private readonly plansRepo: TrainerMembersPlansRepository,
  ) {}

  /** Resolves paginated assigned members list with canonical PaginationMeta. */
  async listMembers(userId: string, query: TrainerMembersListQueryDto): Promise<TrainerMembersPaginatedResult> {
    const { gymId, branchId, trainerStaffId } = await this.resolveScope(userId);
    const search = query.search ? sanitizePlainText(query.search) : '';
    const { rows, total } = await this.readRepo.findAssignedMembers({
      gymId, branchId, trainerStaffId, search, status: query.status,
      progressStatus: query.progressStatus, page: query.page, limit: query.limit,
      sortBy: query.sortBy, sortDirection: query.sortDirection,
    });
    const members = rows.map((row) => TrainerMembersMapper.toMemberWire(row));
    return {
      message: TRAINER_MEMBERS_MESSAGES.LIST_LOADED,
      data: { members, total, page: query.page, limit: query.limit },
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  /** Aggregates KPI stats strictly across trainer's assigned roster. */
  async getStats(userId: string): Promise<TrainerMembersStatsWireData> {
    const { gymId, branchId, trainerStaffId } = await this.resolveScope(userId);
    return this.readRepo.aggregateStats(gymId, branchId, trainerStaffId);
  }

  /** Fetches single assigned member profile including trainer notes (404 if unassigned). */
  async getMemberDetail(userId: string, memberId: string): Promise<TrainerMemberWireData> {
    const { gymId, branchId, trainerStaffId } = await this.resolveScope(userId);
    const row = await this.readRepo.findAssignedMemberById(gymId, branchId, trainerStaffId, memberId);
    if (!row) throw new TrainerMembersMemberNotFoundException();
    const notes = await this.plansRepo.findMemberNotes(gymId, memberId, trainerStaffId);
    return TrainerMembersMapper.toMemberWire(row, notes);
  }

  /** Fetches current UTC month attendance calendar for an assigned member. */
  async getMemberAttendance(userId: string, memberId: string): Promise<TrainerMemberAttendanceDayWire[]> {
    const { gymId, branchId, trainerStaffId } = await this.resolveScope(userId);
    const member = await this.readRepo.findAssignedMemberById(gymId, branchId, trainerStaffId, memberId);
    if (!member) throw new TrainerMembersMemberNotFoundException();
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const lastDay = String(new Date(Date.UTC(year, now.getUTCMonth() + 1, 0)).getUTCDate()).padStart(2, '0');
    const rows = await this.plansRepo.findMemberAttendance(gymId, memberId, `${year}-${month}-01`, `${year}-${month}-${lastDay}`);
    return TrainerMembersMapper.toAttendanceDays(rows, now);
  }

  /** Fetches progress entries for an assigned member (excluding encrypted medical notes). */
  async getMemberProgress(userId: string, memberId: string): Promise<TrainerMemberProgressEntryWire[]> {
    const { gymId, branchId, trainerStaffId } = await this.resolveScope(userId);
    const member = await this.readRepo.findAssignedMemberById(gymId, branchId, trainerStaffId, memberId);
    if (!member) throw new TrainerMembersMemberNotFoundException();
    const rows = await this.plansRepo.findMemberProgressLogs(gymId, memberId);
    return rows.map((row) => TrainerMembersMapper.toProgressWire(row));
  }

  /** Lists active gym diet plans available for assignment. */
  async listDietPlans(): Promise<{ dietPlans: TrainerDietSnapshotWire[]; total: number }> {
    const gymId = this.tenantContext.getGymId();
    const rows = await this.plansRepo.findDietPlans(gymId);
    const dietPlans = rows.map((row) => TrainerMembersMapper.toDietPlanWire(row));
    return { dietPlans, total: dietPlans.length };
  }

  /** Lists active gym workout plans available for assignment. */
  async listWorkoutPlans(): Promise<{ workouts: TrainerWorkoutSnapshotWire[]; total: number }> {
    const gymId = this.tenantContext.getGymId();
    const rows = await this.plansRepo.findWorkoutPlans(gymId);
    const workouts = rows.map((row) => TrainerMembersMapper.toWorkoutPlanWire(row));
    return { workouts, total: workouts.length };
  }

  /** Returns broadcast audience counts scoped strictly to caller's assigned roster. */
  async getBroadcastSummary(userId: string): Promise<TrainerBroadcastSummaryWireData> {
    const { gymId, branchId, trainerStaffId } = await this.resolveScope(userId);
    return this.readRepo.getBroadcastSummary(gymId, branchId, trainerStaffId);
  }

  private async resolveScope(userId: string): Promise<{ gymId: string; branchId: string | null; trainerStaffId: string }> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, userId);
    if (!staff) throw new TrainerMembersTrainerNotFoundException();
    return { gymId, branchId, trainerStaffId: staff.id };
  }
}
