// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing attendance-reports controller/service without live DB/Redis.
// FLOW: Jest spec -> createAttendanceReportsHarness() -> stubs TenantContext, RedisCache (CacheLookupResult), ReadRepo.

import { AdminAttendanceReportsQueryController } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-controllers/admin-attendance-reports-query.controller';
import { AdminAttendanceReportsReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-repositories/admin-attendance-reports-read.repository';
import { AdminAttendanceReportsQueryService } from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-services/admin-attendance-reports-query.service';

import type {
  BranchAttendanceTotalRow,
  BranchWeekdayAttendanceRow,
  ReportBranchRow,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-types/admin-attendance-reports.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface AttendanceReportsHarness {
  readonly controller: AdminAttendanceReportsQueryController;
  readonly service: AdminAttendanceReportsQueryService;
  readonly readRepo: {
    listActiveBranches: jest.Mock<Promise<ReportBranchRow[]>, [string, string | null]>;
    fetchBranchTotals: jest.Mock<Promise<BranchAttendanceTotalRow[]>, [string, string | null, string, string]>;
    fetchBranchWeekdayCounts: jest.Mock<Promise<BranchWeekdayAttendanceRow[]>, [string, string | null, string, string]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
  readonly cacheStore: Map<string, unknown>;
}

export function createAttendanceReportsHarness(gymId: string, requestId: string): AttendanceReportsHarness {
  const cacheStore = new Map<string, unknown>();

  const tenantContext = {
    getGymId: jest.fn(() => gymId),
    getRequestId: jest.fn(() => requestId),
  } as unknown as TenantContextService;

  const redisCache = {
    buildKey: jest.fn<string, [string, string, string]>((ns, scope, key) => `${ns}:${scope}:${key}`),
    get: jest.fn<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>(async (key) => (
      cacheStore.has(key) ? { status: 'HIT', value: cacheStore.get(key) } : { status: 'MISS', value: null }
    )),
    set: jest.fn<Promise<void>, [string, unknown, number]>(async (key, value) => { cacheStore.set(key, value); }),
  };

  const readRepo = {
    listActiveBranches: jest.fn<Promise<ReportBranchRow[]>, [string, string | null]>(async () => []),
    fetchBranchTotals: jest.fn<Promise<BranchAttendanceTotalRow[]>, [string, string | null, string, string]>(async () => []),
    fetchBranchWeekdayCounts: jest.fn<Promise<BranchWeekdayAttendanceRow[]>, [string, string | null, string, string]>(async () => []),
  };

  const service = new AdminAttendanceReportsQueryService(
    tenantContext,
    readRepo as unknown as AdminAttendanceReportsReadRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    controller: new AdminAttendanceReportsQueryController(service),
    service,
    readRepo,
    redisCache,
    cacheStore,
  };
}
