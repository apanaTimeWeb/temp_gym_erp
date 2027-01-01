// RESPONSIBILITY: Fail-closed query service for member/staff attendance lists, KPIs, trend, branch refs, and roster options with SHA-256 cache keys (Rules 0G, 106, 118).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache(ver stamp) + ReadRepos -> masked DTOs.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  ATTENDANCE_CACHE_CONFIG,
  ATTENDANCE_LIMITS,
  ATTENDANCE_MESSAGES,
  ATTENDANCE_PATTERNS,
  AttendanceDateRangeFilter,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import { resolveAttendanceDateWindow } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-domain/admin-attendance-dashboard.domain';
import {
  AttendanceBranchNotFoundException,
  AttendanceInvalidDateRangeException,
  AttendanceInvalidIdException,
  AttendanceQueryFailedException,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-exceptions/admin-attendance-dashboard.exceptions';
import {
  mapMemberRowToWire,
  mapStaffRowToWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-mappers/admin-attendance-dashboard.mapper';
import { AdminAttendanceDashboardMemberReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-member-read.repository';
import { AdminAttendanceDashboardStaffReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-staff-read.repository';

import type {
  AttendanceWindowQueryDto,
  MemberAttendanceListQueryDto,
  StaffAttendanceListQueryDto,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-dto/admin-attendance-dashboard-query.dto';
import type {
  AttendanceBranchRefWire,
  AttendanceSummaryWire,
  AttendanceTrendPointWire,
  MemberAttendanceWire,
  PaginatedResponse,
  StaffAttendanceListData,
  StaffOptionWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminAttendanceDashboardQueryService {
  private readonly logger = new Logger(AdminAttendanceDashboardQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly memberRepo: AdminAttendanceDashboardMemberReadRepository,
    private readonly staffRepo: AdminAttendanceDashboardStaffReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private normalizeBranchFilter(raw: string | undefined): string | undefined {
    if (!raw || raw.toUpperCase() === ATTENDANCE_LIMITS.ALL_SENTINEL) return undefined;
    if (!ATTENDANCE_PATTERNS.UUID.test(raw)) throw new AttendanceInvalidIdException();
    return raw;
  }

  private hashKey(raw: string | undefined): string {
    return raw ? createHash('sha256').update(raw).digest('hex').slice(0, 16) : '';
  }

  private async getCacheVersion(gymId: string): Promise<string> {
    const found = await this.redisCache.get<string>(this.redisCache.buildKey(ATTENDANCE_CACHE_CONFIG.NAMESPACE, gymId, 'ver'));
    return found.status === CACHE_HEADER_VALUES.HIT && found.value ? found.value : '0';
  }

  private handleError(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof AttendanceInvalidIdException ||
      error instanceof AttendanceInvalidDateRangeException ||
      error instanceof AttendanceBranchNotFoundException
    ) throw error;
    this.logger.error(`Attendance ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new AttendanceQueryFailedException();
  }

  async fetchRecords(query: MemberAttendanceListQueryDto): Promise<PaginatedResponse<MemberAttendanceWire[]>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = this.normalizeBranchFilter(query.branchId);
    const page = query.page ?? ATTENDANCE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? ATTENDANCE_LIMITS.DEFAULT_LIMIT;
    try {
      if (branchId && !(await this.memberRepo.existsActiveBranch(gymId, branchId))) {
        throw new AttendanceBranchNotFoundException();
      }
      const tz = await this.memberRepo.getTenantTimezone(gymId);
      const window = resolveAttendanceDateWindow(new Date(), tz, query.dateRange ?? AttendanceDateRangeFilter.TODAY, query.startDate, query.endDate);
      const { rows, total } = await this.memberRepo.findMemberRecords({ gymId, branchId, search: query.search, status: query.status, window, page, limit });
      return { data: rows.map(mapMemberRowToWire), meta: buildPaginationMeta(total, page, limit), message: ATTENDANCE_MESSAGES.RECORDS_LOADED };
    } catch (error) { this.handleError(error, 'records', gymId, requestId); }
  }

  async fetchSummary(query: AttendanceWindowQueryDto): Promise<AttendanceSummaryWire> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = this.normalizeBranchFilter(query.branchId);
    try {
      if (branchId && !(await this.memberRepo.existsActiveBranch(gymId, branchId))) {
        throw new AttendanceBranchNotFoundException();
      }
      const tz = await this.memberRepo.getTenantTimezone(gymId);
      const w = resolveAttendanceDateWindow(new Date(), tz, query.dateRange ?? AttendanceDateRangeFilter.TODAY, query.startDate, query.endDate);
      return await this.memberRepo.getSummary(gymId, branchId, w);
    } catch (error) { this.handleError(error, 'summary', gymId, requestId); }
  }

  async fetchTrend(query: AttendanceWindowQueryDto): Promise<AttendanceTrendPointWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = this.normalizeBranchFilter(query.branchId);
    try {
      if (branchId && !(await this.memberRepo.existsActiveBranch(gymId, branchId))) {
        throw new AttendanceBranchNotFoundException();
      }
      const tz = await this.memberRepo.getTenantTimezone(gymId);
      const w = resolveAttendanceDateWindow(new Date(), tz, query.dateRange ?? AttendanceDateRangeFilter.THIS_WEEK, query.startDate, query.endDate);
      return await this.memberRepo.getTrend(gymId, branchId, w);
    } catch (error) { this.handleError(error, 'trend', gymId, requestId); }
  }

  async fetchBranchReferences(): Promise<{ items: AttendanceBranchRefWire[] }> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try { return { items: await this.memberRepo.findBranchRefs(gymId) }; }
    catch (error) { this.handleError(error, 'branchRefs', gymId, requestId); }
  }

  async fetchStaffRecords(query: StaffAttendanceListQueryDto): Promise<PaginatedResponse<StaffAttendanceListData>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? ATTENDANCE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? ATTENDANCE_LIMITS.DEFAULT_LIMIT;
    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(
        ATTENDANCE_CACHE_CONFIG.NAMESPACE, gymId,
        `staff:${ver}:${page}:${limit}:${query.role ?? ''}:${this.hashKey(query.branchName)}:${query.status ?? ''}:${query.date ?? ''}:${this.hashKey(query.search)}`,
      );
      const cached = await this.redisCache.get<PaginatedResponse<StaffAttendanceListData>>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const tz = await this.memberRepo.getTenantTimezone(gymId);
      const { rows, total, counts } = await this.staffRepo.findStaffRecords({
        gymId, search: query.search, role: query.role, branchName: query.branchName, status: query.status, date: query.date, page, limit,
      });
      const result: PaginatedResponse<StaffAttendanceListData> = {
        data: { items: rows.map((r) => mapStaffRowToWire(r, tz)), counts },
        meta: buildPaginationMeta(total, page, limit),
        message: ATTENDANCE_MESSAGES.STAFF_RECORDS_LOADED,
      };
      await this.redisCache.set(cacheKey, result, ATTENDANCE_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) { this.handleError(error, 'staffRecords', gymId, requestId); }
  }

  async fetchStaffOptions(): Promise<StaffOptionWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try { return await this.staffRepo.findStaffOptions(gymId); }
    catch (error) { this.handleError(error, 'staffOptions', gymId, requestId); }
  }
}
