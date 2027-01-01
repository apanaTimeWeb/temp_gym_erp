// RESPONSIBILITY: Standalone NestJS testing harness bootstrapping communications-automations offline (Gate 8).
// FLOW: Jest test -> createCommAutomationsHarness() -> isolated TestingModule with mocked host contracts.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerCommAutomationsReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/manager-communications-automations-read.repository';
import { ManagerCommAutomationsWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/manager-communications-automations-write.repository';
import { ManagerCommAutomationsOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-services/manager-communications-automations-orchestrator.service';
import { ManagerCommAutomationsQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-services/manager-communications-automations-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-tests/harness/communications-automations.seed';

export interface CommAutomationsHarness {
  readonly moduleRef: TestingModule;
  readonly queryService: ManagerCommAutomationsQueryService;
  readonly orchestrator: ManagerCommAutomationsOrchestratorService;
  readonly readRepo: jest.Mocked<ManagerCommAutomationsReadRepository>;
  readonly writeRepo: jest.Mocked<ManagerCommAutomationsWriteRepository>;
  readonly redisCache: {
    buildKey: jest.Mock;
    get: jest.Mock;
    set: jest.Mock;
    delMany: jest.Mock;
  };
}

/** Creates an isolated NestJS testing module wired with deterministic host contract mocks. */
export async function createCommAutomationsHarness(): Promise<CommAutomationsHarness> {
  const readRepo = {
    findPaginated: jest.fn(),
    findById: jest.fn(),
    doesTemplateExistInScope: jest.fn(),
  } as unknown as jest.Mocked<ManagerCommAutomationsReadRepository>;

  const writeRepo = {
    lockActiveById: jest.fn(),
    insertAutomation: jest.fn(),
    updateAutomationById: jest.fn(),
    softDeleteById: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<ManagerCommAutomationsWriteRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerCommAutomationsQueryService,
      ManagerCommAutomationsOrchestratorService,
      { provide: ManagerCommAutomationsReadRepository, useValue: readRepo },
      { provide: ManagerCommAutomationsWriteRepository, useValue: writeRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => HARNESS_GYM_ID,
          getBranchId: () => HARNESS_BRANCH_ID,
          getRequestId: () => '99999999-9999-4999-8999-999999999999',
        },
      },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (fn: () => void) => void }) => Promise<unknown>) => {
            const hooks: Array<() => void> = [];
            const res = await work({ manager: {}, onAfterCommit: (fn) => hooks.push(fn) });
            for (const h of hooks) h();
            return res;
          }),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(async (_in: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
            const r = await action();
            return { replayed: false, ...r };
          }),
        },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    queryService: moduleRef.get(ManagerCommAutomationsQueryService),
    orchestrator: moduleRef.get(ManagerCommAutomationsOrchestratorService),
    readRepo,
    writeRepo,
    redisCache,
  };
}
