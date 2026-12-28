// RESPONSIBILITY: Standalone NestJS testing harness bootstrapping support-tickets offline (Gate 8).
// FLOW: Jest test -> createSupportTicketsHarness() -> isolated TestingModule with mocked host contracts.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerSupportTicketsReadRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-read.repository';
import { ManagerSupportTicketsWriteRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-write.repository';
import { ManagerSupportTicketsOrchestratorService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-orchestrator.service';
import { ManagerSupportTicketsQueryService } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-services/manager-support-tickets-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-tests/harness/support-tickets.seed';

export interface SupportTicketsHarness {
  readonly moduleRef: TestingModule;
  readonly queryService: ManagerSupportTicketsQueryService;
  readonly orchestrator: ManagerSupportTicketsOrchestratorService;
  readonly readRepo: jest.Mocked<ManagerSupportTicketsReadRepository>;
  readonly writeRepo: jest.Mocked<ManagerSupportTicketsWriteRepository>;
  readonly redisCache: {
    buildKey: jest.Mock;
    get: jest.Mock;
    set: jest.Mock;
    delMany: jest.Mock;
  };
}

/** Creates an isolated NestJS testing module wired with deterministic host contract mocks. */
export async function createSupportTicketsHarness(): Promise<SupportTicketsHarness> {
  const readRepo = {
    findPaginated: jest.fn(),
    findById: jest.fn(),
    getStats: jest.fn(),
  } as unknown as jest.Mocked<ManagerSupportTicketsReadRepository>;

  const writeRepo = {
    lockActiveById: jest.fn(),
    insertSupportTicket: jest.fn(),
    updateSupportTicketById: jest.fn(),
    appendMessageById: jest.fn(),
    softDeleteById: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<ManagerSupportTicketsWriteRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerSupportTicketsQueryService,
      ManagerSupportTicketsOrchestratorService,
      { provide: ManagerSupportTicketsReadRepository, useValue: readRepo },
      { provide: ManagerSupportTicketsWriteRepository, useValue: writeRepo },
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
    queryService: moduleRef.get(ManagerSupportTicketsQueryService),
    orchestrator: moduleRef.get(ManagerSupportTicketsOrchestratorService),
    readRepo,
    writeRepo,
    redisCache,
  };
}
