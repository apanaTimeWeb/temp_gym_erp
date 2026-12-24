// RESPONSIBILITY: Read-only query service for attendance report summary/heatmap and branch references with tenant Redis caching.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  ATTENDANCE_REPORTS_CACHE_CONFIG,
  ATTENDANCE_REPORTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-constants/admin-attendance-reports.constants';
import {
  parseOptionalReportBranchId,
  validateReportDateRange,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-domain/admin-attendance-reports.domain';
import {
  AttendanceReportsBranchNotFoundException,
  AttendanceReportsInvalidDatesException,
  AttendanceReportsInvalidIdException,
  AttendanceReportsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-exceptions/admin-attendance-reports.exceptions';
import {
  buildAttendanceReportPayload,
  formatAttendanceReportAsRag,
  formatBranchRefsAsRag,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-mappers/admin-attendance-reports.mapper';
import { AdminAttendanceReportsReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-repositories/admin-attendance-reports-read.repository';

import type {
  AttendanceReportBranchRefsQueryDto,
  AttendanceReportQueryDto,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-dto/admin-attendance-reports-query.dto';
import type {
  AttendanceReportBranchRefsResult,
  AttendanceReportResult,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-types/admin-attendance-reports.types';

/** Read-only analytics service aggregating member attendance check-ins with strict tenant scoping. */
@Injectable()
export class AdminAttendanceReportsQueryService {
  private readonly logger = new Logger(AdminAttendanceReportsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminAttendanceReportsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async getAttendanceReport(query: AttendanceReportQueryDto): Promise<AttendanceReportResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const inclusiveDays = validateReportDateRange(query.from, query.to);
    const branchId = parseOptionalReportBranchId(query.branchId);

    try {
      const cacheKey = this.redisCache.buildKey(
        ATTENDANCE_REPORTS_CACHE_CONFIG.NAMESPACE,
        gymId,
        `report:${branchId ?? 'all'}:${query.from}:${query.to}`,
      );
      const cached = await this.redisCache.get<AttendanceReportResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const branches = await this.readRepo.listActiveBranches(gymId, branchId);
        if (branchId && branches.length === 0) throw new AttendanceReportsBranchNotFoundException();
        const [totals, weekdays] = await Promise.all([
          this.readRepo.fetchBranchTotals(gymId, branchId, query.from, query.to),
          this.readRepo.fetchBranchWeekdayCounts(gymId, branchId, query.from, query.to),
        ]);
        payload = {
          success: true,
          message: ATTENDANCE_REPORTS_MESSAGES.REPORT_OK,
          data: buildAttendanceReportPayload(branches, totals, weekdays, inclusiveDays),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, ATTENDANCE_REPORTS_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatAttendanceReportAsRag(payload.data, query.from, query.to);
      return { ...payload, requestId };
    } catch (error) {
      if (
        error instanceof AttendanceReportsInvalidDatesException ||
        error instanceof AttendanceReportsInvalidIdException ||
        error instanceof AttendanceReportsBranchNotFoundException
      ) { throw error; }
      this.logger.error(`Attendance report failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AttendanceReportsQueryFailedException();
    }
  }

  async getBranchReferences(query: AttendanceReportBranchRefsQueryDto): Promise<AttendanceReportBranchRefsResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const cacheKey = this.redisCache.buildKey(
        ATTENDANCE_REPORTS_CACHE_CONFIG.NAMESPACE,
        gymId,
        'branch_refs',
      );
      const cached = await this.redisCache.get<AttendanceReportBranchRefsResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const items = await this.readRepo.listActiveBranches(gymId, null);
        payload = {
          success: true,
          message: ATTENDANCE_REPORTS_MESSAGES.BRANCH_REFS_OK,
          data: { items },
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, ATTENDANCE_REPORTS_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatBranchRefsAsRag(payload.data.items);
      return { ...payload, requestId };
    } catch (error) {
      this.logger.error(`Attendance report branch refs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new AttendanceReportsQueryFailedException();
    }
  }
}
