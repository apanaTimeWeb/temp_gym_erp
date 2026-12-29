// RESPONSIBILITY: Read-side service assembling members directory lists, populated detail, stats, and catalog lookups (Rules 0G, 12, 71, 109).
// FLOW: QueryController -> QueryService -> ReadRepo/LookupsRepo -> Mapper -> Wire DTOs / PaginationMeta.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { MANAGER_MEMBERS_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';
import { isValidMemberCivilDate } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain';
import {
  MembersDirectoryInvalidDateRangeException,
  MembersDirectoryNotFoundException,
  MembersDirectoryQueryFailedException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions';
import {
  mapAttendanceRowToWire,
  mapDietRowToWire,
  mapMemberRowToWire,
  mapPaymentRowToWire,
  mapPlanRowToWire,
  mapWorkoutRowToWire,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory.mapper';
import { ManagerMembersDirectoryLookupsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-lookups.repository';
import { ManagerMembersDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository';

import type { MembersListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-query.dto';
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

/** Read-only query service scoped strictly to verified JWT gymId + branchId. */
@Injectable()
export class ManagerMembersDirectoryQueryService {
  private readonly logger = new Logger(ManagerMembersDirectoryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerMembersDirectoryReadRepository,
    private readonly lookupsRepo: ManagerMembersDirectoryLookupsRepository,
  ) {}

  /** Returns filtered, sorted, paginated members list + PaginationMeta. */
  async listMembers(query: MembersListQueryDto): Promise<MemberListQueryResult> {
    if (query.expiryFrom && !isValidMemberCivilDate(query.expiryFrom)) {
      throw new MembersDirectoryInvalidDateRangeException();
    }
    if (query.expiryTo && !isValidMemberCivilDate(query.expiryTo)) {
      throw new MembersDirectoryInvalidDateRangeException();
    }
    if (query.expiryFrom && query.expiryTo && query.expiryFrom > query.expiryTo) {
      throw new MembersDirectoryInvalidDateRangeException();
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const page = query.page ?? MANAGER_MEMBERS_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MANAGER_MEMBERS_LIMITS.DEFAULT_LIMIT;

    return this.wrapQuery('list', gymId, async () => {
      const tz = await this.readRepo.findBusinessTimezone(gymId);
      const today = formatDateInTimezone(new Date(), tz);
      const { rows, total } = await this.readRepo.findPaginated({
        gymId, branchId, search: query.search, status: query.status, gender: query.gender,
        planId: query.planId, expiryFrom: query.expiryFrom, expiryTo: query.expiryTo,
        sortBy: query.sortBy ?? 'name', sortOrder: query.sortOrder ?? 'asc', page, limit,
      });
      return {
        data: { members: rows.map((r) => mapMemberRowToWire(r, today)), total, page, limit },
        meta: buildPaginationMeta(total, page, limit),
      };
    });
  }

  /** Fetches one populated member detail with recent payments and optional plan snapshot. */
  async getMemberById(id: string): Promise<MemberWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    return this.wrapQuery('detail', gymId, async () => {
      const [tz, row] = await Promise.all([
        this.readRepo.findBusinessTimezone(gymId),
        this.readRepo.findById(gymId, branchId, id),
      ]);
      if (!row) throw new MembersDirectoryNotFoundException();
      const member = mapMemberRowToWire(row, formatDateInTimezone(new Date(), tz));
      const [payments, plan] = await Promise.all([
        this.lookupsRepo.findMemberPayments(gymId, branchId, id, MANAGER_MEMBERS_LIMITS.RECENT_PAYMENTS_LIMIT),
        row.plan_id ? this.lookupsRepo.findPlanById(gymId, row.plan_id) : Promise.resolve(null),
      ]);
      return {
        ...member,
        recentPayments: payments.map(mapPaymentRowToWire),
        ...(plan ? { plan: mapPlanRowToWire(plan) } : {}),
      };
    });
  }

  async getStats(): Promise<MemberStatsWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    return this.wrapQuery('stats', gymId, () => this.readRepo.fetchStats(gymId, branchId));
  }

  async getPlans(): Promise<PlanSnapshotWire[]> {
    const gymId = this.tenantContext.getGymId();
    return this.wrapQuery('plans', gymId, async () => (await this.lookupsRepo.findActivePlans(gymId)).map(mapPlanRowToWire));
  }

  async getTrainers(): Promise<{ staff: Array<{ id: string; name: string; role: string }> }> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    return this.wrapQuery('trainers', gymId, async () => ({ staff: await this.lookupsRepo.findBranchTrainers(gymId, branchId) }));
  }

  async getDietPlans(): Promise<DietPlanSnapshotWire[]> {
    const gymId = this.tenantContext.getGymId();
    return this.wrapQuery('dietPlans', gymId, async () => (await this.lookupsRepo.findDietPlans(gymId)).map(mapDietRowToWire));
  }

  async getWorkouts(): Promise<WorkoutSnapshotWire[]> {
    const gymId = this.tenantContext.getGymId();
    return this.wrapQuery('workouts', gymId, async () => (await this.lookupsRepo.findWorkoutPlans(gymId)).map(mapWorkoutRowToWire));
  }

  async getMemberPayments(memberId: string): Promise<PaymentSnapshotWire[]> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    return this.wrapQuery('memberPayments', gymId, async () =>
      (await this.lookupsRepo.findMemberPayments(gymId, branchId, memberId)).map(mapPaymentRowToWire),
    );
  }

  async getMemberAttendance(memberId: string): Promise<AttendanceSnapshotWire[]> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    return this.wrapQuery('memberAttendance', gymId, async () =>
      (await this.lookupsRepo.findMemberAttendance(gymId, branchId, memberId)).map(mapAttendanceRowToWire),
    );
  }

  private async wrapQuery<T>(op: string, gymId: string, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Members ${op} failed requestId=${this.tenantContext.getRequestId()} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new MembersDirectoryQueryFailedException();
    }
  }
}
