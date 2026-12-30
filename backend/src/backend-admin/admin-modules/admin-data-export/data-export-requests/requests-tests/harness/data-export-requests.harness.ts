// RESPONSIBILITY: Offline 4-slot DI harness for unit-testing AdminDataExportRequestsOrchestratorService without live DB/Redis (Rule 49).
// FLOW: Jest spec -> createDataExportHarness() -> stubs TenantContext, TenantDbManager, UnitOfWork (local hooks), IdempotencyService, and repos.

import { AdminDataExportRequestsCommandController } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-controllers/admin-data-export-requests-command.controller';
import { AdminDataExportRequestsQueryController } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-controllers/admin-data-export-requests-query.controller';
import { AdminDataExportRequestsReadRepository } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/admin-data-export-requests-read.repository';
import { AdminDataExportRequestsWriteRepository } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/admin-data-export-requests-write.repository';
import { AdminDataExportRequestsOrchestratorService } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-services/admin-data-export-requests-orchestrator.service';

import type {
  DataExportAuditEventInput,
  DataExportBranchView,
  DataExportInsertInput,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-types/admin-data-export-requests.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyResult, IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { DataSource, EntityManager } from 'typeorm';

export interface DataExportHarness {
  readonly controller: AdminDataExportRequestsCommandController;
  readonly queryController: AdminDataExportRequestsQueryController;
  readonly orchestrator: AdminDataExportRequestsOrchestratorService;
  readonly inserted: DataExportInsertInput[];
  readonly eventsAndAudits: DataExportAuditEventInput[];
  readonly readRepo: {
    existsActiveBranch: jest.Mock<Promise<boolean>, [string, string]>;
    listActiveBranches: jest.Mock<Promise<DataExportBranchView[]>, [string]>;
  };
  readonly writeRepo: {
    insertRequest: jest.Mock<Promise<void>, [EntityManager, DataExportInsertInput]>;
    recordEventAndAudit: jest.Mock<Promise<void>, [EntityManager, DataExportAuditEventInput]>;
  };
  readonly idempotency: { executeOnce: jest.Mock };
}

export function createDataExportHarness(gymId: string, requestId: string): DataExportHarness {
  const inserted: DataExportInsertInput[] = [];
  const eventsAndAudits: DataExportAuditEventInput[] = [];
  const replayCache = new Map<string, IdempotencyResult<Record<string, unknown>>>();

  const tenantContext = {
    getGymId: jest.fn(() => gymId),
    getRequestId: jest.fn(() => requestId),
  } as unknown as TenantContextService;

  const fakeDataSource = {} as DataSource;
  const tenantDbManager = {
    getCurrentTenantDataSource: jest.fn(async () => fakeDataSource),
  } as unknown as TenantDataSourceManagerService;

  const unitOfWork = {
    execute: jest.fn(async <T>(_ds: DataSource, work: (s: { manager: EntityManager; addAfterCommitHook: (fn: () => Promise<void>) => void }) => Promise<T>): Promise<T> => {
      const hooks: Array<() => Promise<void>> = [];
      const result = await work({
        manager: {} as EntityManager,
        addAfterCommitHook: (fn: () => Promise<void>) => { hooks.push(fn); },
      });
      for (const hook of hooks) await hook();
      return result;
    }),
  } as unknown as UnitOfWorkService;

  const executeOnce = jest.fn(async <T extends Record<string, unknown>>(
    opts: { idempotencyKey?: string; endpoint: string; tenantScope: string },
    work: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<IdempotencyResult<T>> => {
    const cacheKey = opts.idempotencyKey ? `${opts.tenantScope}:${opts.endpoint}:${opts.idempotencyKey}` : null;
    if (cacheKey && replayCache.has(cacheKey)) {
      const cached = replayCache.get(cacheKey)!;
      return { statusCode: cached.statusCode, body: cached.body as T, replayed: true };
    }
    const produced = await work();
    const stored: IdempotencyResult<T> = { statusCode: produced.statusCode, body: produced.body, replayed: false };
    if (cacheKey) replayCache.set(cacheKey, stored as IdempotencyResult<Record<string, unknown>>);
    return stored;
  });

  const idempotency = { executeOnce };

  const readRepo = {
    existsActiveBranch: jest.fn<Promise<boolean>, [string, string]>(async () => true),
    listActiveBranches: jest.fn<Promise<DataExportBranchView[]>, [string]>(async () => []),
  };

  const writeRepo = {
    insertRequest: jest.fn<Promise<void>, [EntityManager, DataExportInsertInput]>(async (_m, input) => {
      inserted.push(input);
    }),
    recordEventAndAudit: jest.fn<Promise<void>, [EntityManager, DataExportAuditEventInput]>(async (_m, input) => {
      eventsAndAudits.push(input);
    }),
  };

  const orchestrator = new AdminDataExportRequestsOrchestratorService(
    tenantContext,
    tenantDbManager,
    unitOfWork,
    idempotency as unknown as IdempotencyService,
    readRepo as unknown as AdminDataExportRequestsReadRepository,
    writeRepo as unknown as AdminDataExportRequestsWriteRepository,
  );
  const controller = new AdminDataExportRequestsCommandController(orchestrator);
  const queryController = new AdminDataExportRequestsQueryController(
    tenantContext,
    readRepo as unknown as AdminDataExportRequestsReadRepository,
  );

  return { controller, queryController, orchestrator, inserted, eventsAndAudits, readRepo, writeRepo, idempotency };
}
