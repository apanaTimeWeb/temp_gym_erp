// RESPONSIBILITY: Isolated NestJS test harness wiring pt-assignments with mocked core infra (Gate 8, Rule 112).
// FLOW: Unit specs -> createPtAssignmentsHarness() -> exercises services & orchestrator cleanly offline.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerPtAssignmentsAnalyticsRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-analytics.repository';
import { ManagerPtAssignmentsReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-read.repository';
import { ManagerPtAssignmentsWriteRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-write.repository';
import { ManagerPtAssignmentsOrchestratorService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-services/manager-pt-assignments-orchestrator.service';
import { ManagerPtAssignmentsQueryService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-services/manager-pt-assignments-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-tests/harness/pt-assignments.seed';

export interface PtAssignmentsHarness {
  queryService: ManagerPtAssignmentsQueryService;
  orchestrator: ManagerPtAssignmentsOrchestratorService;
  readRepo: {
    findPackages: jest.Mock;
    findPackageById: jest.Mock;
    findPaginatedAssignments: jest.Mock;
    findAssignmentById: jest.Mock;
    findMemberInBranch: jest.Mock;
    isMemberBlacklistedInBranch: jest.Mock;
    findTrainerInBranch: jest.Mock;
    findBusinessTimezone: jest.Mock;
  };
  analyticsRepo: {
    fetchDashboardKpis: jest.Mock;
    fetchTrainerWorkload: jest.Mock;
  };
  writeRepo: {
    lockActiveById: jest.Mock;
    insertAssignment: jest.Mock;
    completeOneSessionConditionally: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  redisCache: {
    buildKey: jest.Mock;
    set: jest.Mock;
  };
}

export async function createPtAssignmentsHarness(): Promise<PtAssignmentsHarness> {
  const readRepo = {
    findPackages: jest.fn(),
    findPackageById: jest.fn(),
    findPaginatedAssignments: jest.fn(),
    findAssignmentById: jest.fn(),
    findMemberInBranch: jest.fn(),
    isMemberBlacklistedInBranch: jest.fn().mockResolvedValue(false),
    findTrainerInBranch: jest.fn(),
    findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
  };
  const analyticsRepo = {
    fetchDashboardKpis: jest.fn(),
    fetchTrainerWorkload: jest.fn(),
  };
  const writeRepo = {
    lockActiveById: jest.fn(),
    insertAssignment: jest.fn(),
    completeOneSessionConditionally: jest.fn(),
    recordEventAndAudit: jest.fn(),
  };
  const redisCache = {
    buildKey: jest.fn((...parts: string[]) => parts.join(':')),
    set: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerPtAssignmentsQueryService,
      ManagerPtAssignmentsOrchestratorService,
      { provide: ManagerPtAssignmentsReadRepository, useValue: readRepo },
      { provide: ManagerPtAssignmentsAnalyticsRepository, useValue: analyticsRepo },
      { provide: ManagerPtAssignmentsWriteRepository, useValue: writeRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => HARNESS_GYM_ID,
          getBranchId: () => HARNESS_BRANCH_ID,
          getRequestId: () => HARNESS_REQUEST_ID,
        },
      },
      {
        provide: TenantDataSourceManagerService,
        useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: unknown) => Promise<unknown>) => {
            const hooks: Array<() => Promise<void> | void> = [];
            const res = await work({
              manager: {},
              onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn),
            });
            for (const fn of hooks) await fn();
            return res;
          }),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(
            async (_opts: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => {
              const out = await work();
              return { ...out, replayed: false };
            },
          ),
        },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryService: moduleRef.get(ManagerPtAssignmentsQueryService),
    orchestrator: moduleRef.get(ManagerPtAssignmentsOrchestratorService),
    readRepo,
    analyticsRepo,
    writeRepo,
    redisCache,
  };
}
