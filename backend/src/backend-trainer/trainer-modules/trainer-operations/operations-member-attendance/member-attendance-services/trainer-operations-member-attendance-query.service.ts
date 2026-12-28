// RESPONSIBILITY: Read-side service enforcing trainer PT-assignment scope, tenant TZ bounds, and pagination meta (Rules 14, 15, 71, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> { data, meta, message }.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  MEMBER_ATTENDANCE_DEFAULT_LIMIT,
  MEMBER_ATTENDANCE_DEFAULT_PAGE,
  MEMBER_ATTENDANCE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import {
  resolveMemberAttendanceDateBounds,
  toDbSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-domain/trainer-operations-member-attendance.domain';
import { MemberAttendanceStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-exceptions/trainer-operations-member-attendance.exceptions';
import {
  mapMemberAttendanceBasicToWire,
  mapMemberAttendanceRowToWire,
  mapMemberStatsRowToWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-mappers/trainer-operations-member-attendance.mapper';
import { MemberAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-repositories/trainer-operations-member-attendance-read.repository';

import type { MemberAttendanceDateFilter } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import type { MemberAttendanceListQueryDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-dto/trainer-operations-member-attendance-query.dto';
import type {
  MemberAttendanceBasicWire,
  MemberAttendancePaginatedResult,
  MemberAttendanceSimpleResult,
  MemberAttendanceStatsWire,
  RawMemberAttendanceStaffRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service for trainer-managed member attendance. */
@Injectable()
export class MemberAttendanceQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: MemberAttendanceReadRepository,
  ) {}

  private async resolveStaffContext(actor: AuthenticatedActor): Promise<{
    gymId: string;
    branchId: string | null;
    staff: RawMemberAttendanceStaffRow;
  }> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new MemberAttendanceStaffMissingException();
    return { gymId, branchId, staff };
  }

  /** Lists paginated MEMBER attendance records scoped strictly to PT-assigned members. */
  async listMemberAttendance(
    actor: AuthenticatedActor,
    query: MemberAttendanceListQueryDto,
  ): Promise<MemberAttendancePaginatedResult> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const page = query.page ?? MEMBER_ATTENDANCE_DEFAULT_PAGE;
    const limit = query.limit ?? MEMBER_ATTENDANCE_DEFAULT_LIMIT;
    const bounds = resolveMemberAttendanceDateBounds(query.date, new Date(), staff.branch_timezone);
    const { rows, total } = await this.readRepo.findMemberAttendancePage({
      gymId,
      branchId,
      ownStaffId: staff.id,
      search: query.search,
      sessionType: toDbSessionType(query.sessionType),
      startDate: bounds.startDate,
      endDate: bounds.endDate,
      sortBy: query.sortBy ?? 'date',
      sortDirection: query.sortDirection ?? 'desc',
      page,
      limit,
    });
    return {
      data: { attendance: rows.map(mapMemberAttendanceRowToWire), total, page, limit },
      meta: buildPaginationMeta(total, page, limit),
      message: MEMBER_ATTENDANCE_MESSAGES.LIST_FETCHED,
    };
  }

  /** Returns attendance summary stats for the requested date window (default TODAY in branch TZ). */
  async getStats(
    actor: AuthenticatedActor,
    dateFilter?: MemberAttendanceDateFilter,
  ): Promise<MemberAttendanceSimpleResult<MemberAttendanceStatsWire>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const bounds = resolveMemberAttendanceDateBounds(dateFilter ?? 'TODAY', new Date(), staff.branch_timezone);
    const row = await this.readRepo.findStats(gymId, branchId, staff.id, bounds.startDate, bounds.endDate);
    return { data: mapMemberStatsRowToWire(row), message: MEMBER_ATTENDANCE_MESSAGES.STATS_FETCHED };
  }

  /** Returns masked basic lookup of active PT-assigned members. */
  async listMembersBasic(
    actor: AuthenticatedActor,
  ): Promise<MemberAttendanceSimpleResult<MemberAttendanceBasicWire[]>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const rows = await this.readRepo.findAssignedMembersBasic(gymId, branchId, staff.id);
    return { data: rows.map(mapMemberAttendanceBasicToWire), message: MEMBER_ATTENDANCE_MESSAGES.MEMBERS_FETCHED };
  }
}
