// RESPONSIBILITY: Standalone DI testing harness stubbing the 5 host core slots + split repos for finance-staff-dues-management.
// FLOW: Unit specs -> createFinanceStaffDuesHarness() -> isolated NestJS TestingModule.

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinanceStaffDuesManagementCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-controllers/admin-finance-staff-dues-management-command.controller';
import { AdminFinanceStaffDuesManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/admin-finance-staff-dues-management-read.repository';
import { AdminFinanceStaffDuesManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/admin-finance-staff-dues-management-write.repository';
import { AdminFinanceStaffDuesManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-services/admin-finance-staff-dues-management-orchestrator.service';
import {
  FIXTURE_GYM_ID,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-tests/fixtures/admin-finance-staff-dues-management-mock-scenarios';

export interface FinanceStaffDuesHarness {
  readonly commandController: AdminFinanceStaffDuesManagementCommandController;
  readonly readRepo: { findActiveStaffOwner: jest.Mock };
  readonly writeRepo: {
    lockStaffRow: jest.Mock;
    lockOpenDuesForStaff: jest.Mock;
    applyDueAllocations: jest.Mock;
    settlePendingPayrollsFifo: jest.Mock;
    postDuePaidLedgerJournal: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  readonly idempotency: { executeOnce: jest.Mock };
  readonly redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock };
}

export async function createFinanceStaffDuesHarness(
  gymId: string = FIXTURE_GYM_ID,
): Promise<FinanceStaffDuesHarness> {
  const afterCommitHooks: Array<() => Promise<void> | void> = [];
  const readRepo = { findActiveStaffOwner: jest.fn().mockResolvedValue(null) };
  const writeRepo = {
    lockStaffRow: jest.fn().mockResolvedValue(true),
    lockOpenDuesForStaff: jest.fn().mockResolvedValue([]),
    applyDueAllocations: jest.fn().mockResolvedValue(undefined),
    settlePendingPayrollsFifo: jest.fn().mockResolvedValue(undefined),
    postDuePaidLedgerJournal: jest.fn().mockResolvedValue('jrn-due-test'),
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
    controllers: [AdminFinanceStaffDuesManagementCommandController],
    providers: [
      AdminFinanceStaffDuesManagementOrchestratorService,
      { provide: AdminFinanceStaffDuesManagementReadRepository, useValue: readRepo },
      { provide: AdminFinanceStaffDuesManagementWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-due' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    commandController: moduleRef.get(AdminFinanceStaffDuesManagementCommandController),
    readRepo,
    writeRepo,
    idempotency,
    redisCache,
  };
}
