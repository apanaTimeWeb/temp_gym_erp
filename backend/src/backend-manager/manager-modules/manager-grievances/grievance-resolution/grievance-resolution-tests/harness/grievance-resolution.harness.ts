// RESPONSIBILITY: Standalone NestJS testing harness bootstrapping grievance-resolution offline (Gate 8).
// FLOW: Jest test -> createGrievanceResolutionHarness() -> isolated TestingModule with mocked host contracts.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerGrievanceResolutionReadRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-read.repository';
import { ManagerGrievanceResolutionWriteRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-write.repository';
import { ManagerGrievanceResolutionOrchestratorService } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-services/manager-grievance-resolution-orchestrator.service';
import { ManagerGrievanceResolutionQueryService } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-services/manager-grievance-resolution-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-tests/harness/grievance-resolution.seed';

export interface GrievanceResolutionHarness {
  readonly moduleRef: TestingModule;
  readonly queryService: ManagerGrievanceResolutionQueryService;
  readonly orchestrator: ManagerGrievanceResolutionOrchestratorService;
  readonly readRepo: jest.Mocked<ManagerGrievanceResolutionReadRepository>;
  readonly writeRepo: jest.Mocked<ManagerGrievanceResolutionWriteRepository>;
  readonly redisCache: {
    buildKey: jest.Mock;
    get: jest.Mock;
    set: jest.Mock;
    delMany: jest.Mock;
  };
}

/** Creates an isolated NestJS testing module wired with deterministic host contract mocks. */
export async function createGrievanceResolutionHarness(): Promise<GrievanceResolutionHarness> {
  const readRepo = {
    findPaginated: jest.fn(),
    findById: jest.fn(),
    getStats: jest.fn(),
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    doesMemberExistInBranch: jest.fn(),
  } as unknown as jest.Mocked<ManagerGrievanceResolutionReadRepository>;

  const writeRepo = {
    lockActiveById: jest.fn(),
    insertGrievance: jest.fn(),
    updateGrievanceById: jest.fn(),
    resolveById: jest.fn(),
    softDeleteById: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<ManagerGrievanceResolutionWriteRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerGrievanceResolutionQueryService,
      ManagerGrievanceResolutionOrchestratorService,
      { provide: ManagerGrievanceResolutionReadRepository, useValue: readRepo },
      { provide: ManagerGrievanceResolutionWriteRepository, useValue: writeRepo },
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
    queryService: moduleRef.get(ManagerGrievanceResolutionQueryService),
    orchestrator: moduleRef.get(ManagerGrievanceResolutionOrchestratorService),
    readRepo,
    writeRepo,
    redisCache,
  };
}
