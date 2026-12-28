// RESPONSIBILITY: Read-side service enforcing trainer self/assigned scope, tenant timezone bounds, and pagination meta (Rules 14, 15, 71, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> { data, meta, message }.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  TRAINER_ATTENDANCE_DEFAULT_LIMIT,
  TRAINER_ATTENDANCE_DEFAULT_PAGE,
  TRAINER_ATTENDANCE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import { resolveAttendanceDateBounds } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-domain/trainer-operations-trainer-attendance.domain';
import {
  TrainerAttendanceForbiddenScopeException,
  TrainerAttendanceStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-exceptions/trainer-operations-trainer-attendance.exceptions';
import {
  mapAttendanceRowToWire,
  mapMemberBasicRowToWire,
  mapStatsRowToWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-mappers/trainer-operations-trainer-attendance.mapper';
import { TrainerAttendanceReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-repositories/trainer-operations-trainer-attendance-read.repository';

import type {
  TrainerAttendanceDateFilter,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import type { TrainerAttendanceListQueryDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-dto/trainer-operations-trainer-attendance-query.dto';
import type {
  RawAttendanceStaffRow,
  TrainerAttendanceMemberBasicWire,
  TrainerAttendancePaginatedResult,
  TrainerAttendanceSimpleResult,
  TrainerAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service for trainer personal and assigned-member attendance. */
@Injectable()
export class TrainerAttendanceQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerAttendanceReadRepository,
  ) {}

  private async resolveStaffContext(actor: AuthenticatedActor): Promise<{
    gymId: string;
    branchId: string | null;
    staff: RawAttendanceStaffRow;
  }> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerAttendanceStaffMissingException();
    return { gymId, branchId, staff };
  }

  /** Lists paginated attendance records scoped to own staff row and PT-assigned members. */
  async listAttendance(
    actor: AuthenticatedActor,
    query: TrainerAttendanceListQueryDto,
  ): Promise<TrainerAttendancePaginatedResult> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    if (query.staffId && query.staffId !== staff.id) {
      throw new TrainerAttendanceForbiddenScopeException();
    }
    const page = query.page ?? TRAINER_ATTENDANCE_DEFAULT_PAGE;
    const limit = query.limit ?? TRAINER_ATTENDANCE_DEFAULT_LIMIT;
    const bounds = resolveAttendanceDateBounds(query.date, new Date(), staff.branch_timezone);
    const { rows, total } = await this.readRepo.findAttendancePage({
      gymId,
      branchId,
      ownStaffId: staff.id,
      type: query.type,
      search: query.search,
      startDate: bounds.startDate,
      endDate: bounds.endDate,
      sortBy: query.sortBy ?? 'date',
      sortDirection: query.sortDirection ?? 'desc',
      page,
      limit,
    });
    return {
      data: { attendance: rows.map(mapAttendanceRowToWire), total, page, limit },
      meta: buildPaginationMeta(total, page, limit),
      message: TRAINER_ATTENDANCE_MESSAGES.LIST_FETCHED,
    };
  }

  /** Returns trainer-scoped check-in stats for the requested range (default TODAY in branch TZ). */
  async getStats(
    actor: AuthenticatedActor,
    range?: TrainerAttendanceDateFilter,
  ): Promise<TrainerAttendanceSimpleResult<TrainerAttendanceStatsWire>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const bounds = resolveAttendanceDateBounds(range ?? 'TODAY', new Date(), staff.branch_timezone);
    const row = await this.readRepo.findStats(gymId, branchId, staff.id, bounds.startDate, bounds.endDate);
    return {
      data: mapStatsRowToWire(row),
      message: TRAINER_ATTENDANCE_MESSAGES.STATS_FETCHED,
    };
  }

  /** Returns basic masked lookup list of active PT-assigned members. */
  async listMembersBasic(
    actor: AuthenticatedActor,
  ): Promise<TrainerAttendanceSimpleResult<TrainerAttendanceMemberBasicWire[]>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const rows = await this.readRepo.findAssignedMembersBasic(gymId, branchId, staff.id);
    return {
      data: rows.map(mapMemberBasicRowToWire),
      message: TRAINER_ATTENDANCE_MESSAGES.MEMBERS_FETCHED,
    };
  }
}
