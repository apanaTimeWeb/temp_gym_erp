// RESPONSIBILITY: Read-only query service for attendance records, stats, history & member/staff lookups (Rules 12, 39, 71).
// FLOW: QueryController -> ManagerAttendanceTrackingQueryService -> Read/LookupRepo -> Mappers -> PaginationMeta.
import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { ATTENDANCE_LIMITS } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';
import {
  normalizeStatusToDb,
  parseCivilDate,
  resolveRangeWindow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-domain/manager-attendance-tracking.domain';
import {
  AttendanceInvalidDateException,
  AttendanceQueryFailedException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-exceptions/manager-attendance-tracking.exceptions';
import {
  toAttendanceWire,
  toMemberSnapshotWire,
  toStaffSnapshotWire,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-mappers/manager-attendance-tracking.mapper';
import { ManagerAttendanceTrackingLookupRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-lookup.repository';
import { ManagerAttendanceTrackingReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-read.repository';

import type {
  ManagerAttendanceHistoryQueryDto,
  ManagerAttendanceListQueryDto,
  ManagerAttendanceLookupQueryDto,
  ManagerAttendanceStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-dto/manager-attendance-tracking-query.dto';
import type {
  AttendanceListServiceResult,
  AttendanceStatsWire,
  AttendanceWire,
  MemberSnapshotWire,
  StaffSnapshotWire,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';

@Injectable()
export class ManagerAttendanceTrackingQueryService {
  private readonly logger = new Logger(ManagerAttendanceTrackingQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerAttendanceTrackingReadRepository,
    private readonly lookupRepo: ManagerAttendanceTrackingLookupRepository,
  ) {}

  private fail(op: string, gymId: string, requestId: string, error: unknown): never {
    if (error instanceof AttendanceInvalidDateException) throw error;
    this.logger.error(`Attendance ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new AttendanceQueryFailedException();
  }

  async findAllRecords(query: ManagerAttendanceListQueryDto): Promise<AttendanceListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? ATTENDANCE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? ATTENDANCE_LIMITS.DEFAULT_LIMIT;
    try {
      const tz = await this.readRepo.getTenantTimezone(gymId);
      const date = query.date ? parseCivilDate(query.date) : undefined;
      let startDate = !date && query.startDate ? parseCivilDate(query.startDate) : undefined;
      let endDate = !date && query.endDate ? parseCivilDate(query.endDate) : undefined;
      const month = date ? undefined : query.month;
      if (!date && !month && !startDate && !endDate && query.range && query.range !== 'custom') {
        const win = resolveRangeWindow(new Date(), tz, query.range);
        startDate = win.startDate;
        endDate = win.endDate;
      }
      if (startDate && endDate && startDate > endDate) throw new AttendanceInvalidDateException();
      const { rows, total } = await this.readRepo.findPaginated({
        gymId, page, limit, search: query.search, date, startDate, endDate, month,
        status: normalizeStatusToDb(query.status), type: query.type,
      });
      return { data: { attendances: rows.map(toAttendanceWire), total }, meta: buildPaginationMeta(total, page, limit) };
    } catch (error) {
      this.fail('list', gymId, requestId, error);
    }
  }

  async getStats(query: ManagerAttendanceStatsQueryDto): Promise<AttendanceStatsWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const tz = await this.readRepo.getTenantTimezone(gymId);
      const win = resolveRangeWindow(new Date(), tz, query.range);
      return await this.readRepo.getStats(gymId, win);
    } catch (error) {
      this.fail('stats', gymId, requestId, error);
    }
  }

  async findHistory(query: ManagerAttendanceHistoryQueryDto): Promise<AttendanceWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const rows = await this.readRepo.findHistory(gymId, query.userId, query.type, query.month);
      return rows.map(toAttendanceWire);
    } catch (error) {
      this.fail('history', gymId, requestId, error);
    }
  }

  async findMembers(query: ManagerAttendanceLookupQueryDto): Promise<{ members: MemberSnapshotWire[] }> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const rows = await this.lookupRepo.findMemberSnapshots(gymId, query.search, query.status, query.limit ?? ATTENDANCE_LIMITS.MAX_LOOKUP_LIMIT);
      return { members: rows.map(toMemberSnapshotWire) };
    } catch (error) {
      this.fail('membersLookup', gymId, requestId, error);
    }
  }

  async findStaff(query: ManagerAttendanceLookupQueryDto): Promise<{ staff: StaffSnapshotWire[] }> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const rows = await this.lookupRepo.findStaffSnapshots(gymId, query.search, query.status, query.limit ?? ATTENDANCE_LIMITS.MAX_LOOKUP_LIMIT);
      return { staff: rows.map(toStaffSnapshotWire) };
    } catch (error) {
      this.fail('staffLookup', gymId, requestId, error);
    }
  }
}
