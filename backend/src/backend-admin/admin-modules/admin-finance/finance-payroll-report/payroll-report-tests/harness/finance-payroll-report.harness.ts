// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing finance-payroll-report without live DBs/Redis.
// FLOW: Jest spec -> createPayrollReportHarness() -> stubs core services and read repository.

import { AdminFinancePayrollReportQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-controllers/admin-finance-payroll-report-query.controller';
import { AdminFinancePayrollReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-repositories/admin-finance-payroll-report-read.repository';
import { AdminFinancePayrollReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-services/admin-finance-payroll-report-query.service';

import type {
  PayrollBranchRefView,
  PayrollReportRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-types/admin-finance-payroll-report.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface PayrollReportHarness {
  readonly queryController: AdminFinancePayrollReportQueryController;
  readonly queryService: AdminFinancePayrollReportQueryService;
  readonly readRepo: {
    getTenantTimezone: jest.Mock<Promise<string>, [string]>;
    existsBranch: jest.Mock<Promise<boolean>, [string, string]>;
    listBranchReferences: jest.Mock<Promise<PayrollBranchRefView[]>, [string]>;
    fetchPayrollSummary: jest.Mock<
      Promise<PayrollReportRawRow[]>,
      [string, { from: string; to: string; fromMonth: string; toMonth: string; timezone: string; branchId?: string }]
    >;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
}

export function createPayrollReportHarness(gymId: string, requestId: string): PayrollReportHarness {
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
    getTenantTimezone: jest.fn<Promise<string>, [string]>(async () => 'Asia/Kolkata'),
    existsBranch: jest.fn<Promise<boolean>, [string, string]>(async () => true),
    listBranchReferences: jest.fn<Promise<PayrollBranchRefView[]>, [string]>(async () => []),
    fetchPayrollSummary: jest.fn<
      Promise<PayrollReportRawRow[]>,
      [string, { from: string; to: string; fromMonth: string; toMonth: string; timezone: string; branchId?: string }]
    >(async () => []),
  };

  const queryService = new AdminFinancePayrollReportQueryService(
    tenantContext,
    readRepo as unknown as AdminFinancePayrollReportReadRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminFinancePayrollReportQueryController(queryService),
    queryService,
    readRepo,
    redisCache,
  };
}
