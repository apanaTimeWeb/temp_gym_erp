// RESPONSIBILITY: Standalone DI testing harness stubbing the 5 host core slots + split repos for finance-salary-advance-management.
// FLOW: Unit specs -> createFinanceSalaryAdvanceHarness() -> isolated NestJS TestingModule.

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinanceSalaryAdvanceManagementCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-controllers/admin-finance-salary-advance-management-command.controller';
import { AdminFinanceSalaryAdvanceManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-read.repository';
import { AdminFinanceSalaryAdvanceManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-write.repository';
import { AdminFinanceSalaryAdvanceManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-services/admin-finance-salary-advance-management-orchestrator.service';
import {
  FIXTURE_ADVANCE_ID,
  FIXTURE_GYM_ID,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-tests/fixtures/admin-finance-salary-advance-management-mock-scenarios';

export interface FinanceSalaryAdvanceHarness {
  readonly commandController: AdminFinanceSalaryAdvanceManagementCommandController;
  readonly readRepo: { findActiveStaffOwner: jest.Mock };
  readonly writeRepo: { insertAdvance: jest.Mock; postAdvanceLedgerJournal: jest.Mock; recordEventAndAudit: jest.Mock };
  readonly idempotency: { executeOnce: jest.Mock };
  readonly redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock };
}

export async function createFinanceSalaryAdvanceHarness(
  gymId: string = FIXTURE_GYM_ID,
): Promise<FinanceSalaryAdvanceHarness> {
  const afterCommitHooks: Array<() => Promise<void> | void> = [];
  const readRepo = { findActiveStaffOwner: jest.fn().mockResolvedValue(null) };
  const writeRepo = {
    insertAdvance: jest.fn().mockResolvedValue(FIXTURE_ADVANCE_ID),
    postAdvanceLedgerJournal: jest.fn().mockResolvedValue('jrn-adv-test'),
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
    controllers: [AdminFinanceSalaryAdvanceManagementCommandController],
    providers: [
      AdminFinanceSalaryAdvanceManagementOrchestratorService,
      { provide: AdminFinanceSalaryAdvanceManagementReadRepository, useValue: readRepo },
      { provide: AdminFinanceSalaryAdvanceManagementWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-adv' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    commandController: moduleRef.get(AdminFinanceSalaryAdvanceManagementCommandController),
    readRepo,
    writeRepo,
    idempotency,
    redisCache,
  };
}
