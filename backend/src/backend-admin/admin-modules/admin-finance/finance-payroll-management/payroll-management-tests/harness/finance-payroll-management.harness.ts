// RESPONSIBILITY: Standalone DI testing harness stubbing the 5 host core slots + split repos for finance-payroll-management.
// FLOW: Unit specs -> createFinancePayrollHarness() -> isolated NestJS TestingModule (zero DB/Redis needed).

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinancePayrollManagementCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-controllers/admin-finance-payroll-management-command.controller';
import { AdminFinancePayrollManagementQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-controllers/admin-finance-payroll-management-query.controller';
import { AdminFinancePayrollManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/admin-finance-payroll-management-read.repository';
import { AdminFinancePayrollManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/admin-finance-payroll-management-write.repository';
import { AdminFinancePayrollManagementCalculationService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-calculation.service';
import { AdminFinancePayrollManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-orchestrator.service';
import { AdminFinancePayrollManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-query.service';
import { FIXTURE_GYM_ID } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-tests/fixtures/admin-finance-payroll-management-mock-scenarios';

export interface FinancePayrollHarness {
  readonly queryController: AdminFinancePayrollManagementQueryController;
  readonly commandController: AdminFinancePayrollManagementCommandController;
  readonly readRepo: {
    existsActiveBranch: jest.Mock;
    findActiveStaffOwner: jest.Mock;
    findById: jest.Mock;
    findPaginated: jest.Mock;
  };
  readonly writeRepo: {
    lockActiveById: jest.Mock;
    insertPayroll: jest.Mock;
    updatePayroll: jest.Mock;
    postBalancedJournal: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  readonly idempotency: { executeOnce: jest.Mock };
  readonly redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock };
  readonly runAfterCommit: () => Promise<void>;
}

export async function createFinancePayrollHarness(
  gymId: string = FIXTURE_GYM_ID,
): Promise<FinancePayrollHarness> {
  const afterCommitHooks: Array<() => Promise<void> | void> = [];
  const readRepo = {
    existsActiveBranch: jest.fn().mockResolvedValue(true),
    findActiveStaffOwner: jest.fn().mockResolvedValue(null),
    findById: jest.fn().mockResolvedValue(null),
    findPaginated: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  };
  const writeRepo = {
    lockActiveById: jest.fn().mockResolvedValue(null),
    insertPayroll: jest.fn().mockResolvedValue('77777777-7777-4777-8777-777777777771'),
    updatePayroll: jest.fn().mockResolvedValue(undefined),
    postBalancedJournal: jest.fn().mockResolvedValue('jrn-payroll-test'),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  };
  const idempotency = {
    executeOnce: jest.fn(async (_in: unknown, fn: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
      const out = await fn();
      return { replayed: false, statusCode: out.statusCode, body: out.body };
    }),
  };
  const redisCache = {
    buildKey: jest.fn((ns: string, tenant: string, id: string) => `cache:${ns}:${tenant}:${id}`),
    get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };
  const unitOfWork = {
    execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (h: () => Promise<void> | void) => void }) => Promise<unknown>) => {
      const res = await work({ manager: {}, onAfterCommit: (h) => afterCommitHooks.push(h) });
      for (const h of afterCommitHooks) await h();
      return res;
    }),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminFinancePayrollManagementQueryController, AdminFinancePayrollManagementCommandController],
    providers: [
      AdminFinancePayrollManagementQueryService,
      AdminFinancePayrollManagementCalculationService,
      AdminFinancePayrollManagementOrchestratorService,
      { provide: AdminFinancePayrollManagementReadRepository, useValue: readRepo },
      { provide: AdminFinancePayrollManagementWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-payroll' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryController: moduleRef.get(AdminFinancePayrollManagementQueryController),
    commandController: moduleRef.get(AdminFinancePayrollManagementCommandController),
    readRepo,
    writeRepo,
    idempotency,
    redisCache,
    runAfterCommit: async (): Promise<void> => { for (const h of afterCommitHooks) await h(); },
  };
}
