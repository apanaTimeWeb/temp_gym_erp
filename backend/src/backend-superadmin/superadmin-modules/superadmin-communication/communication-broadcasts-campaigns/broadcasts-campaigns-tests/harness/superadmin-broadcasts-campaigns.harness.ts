// RESPONSIBILITY: Provides standalone offline dependency harness for communication-broadcasts-campaigns tests (Rule 0I Gate 4).
// FLOW: Unit & Contract specs -> createBroadcastsTestHarness() -> zero live DB/Redis required.

import { SuperadminBroadcastsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-controllers/superadmin-broadcasts-command.controller';
import { SuperadminBroadcastsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-controllers/superadmin-broadcasts-query.controller';
import { SuperadminBroadcastsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-orchestrator.service';
import { SuperadminBroadcastsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-services/superadmin-broadcasts-query.service';

import type { SuperadminBroadcastsDeliveryRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-delivery.repository';
import type { SuperadminBroadcastsLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-lifecycle.repository';
import type { SuperadminBroadcastsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-read.repository';
import type { SuperadminBroadcastsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-write.repository';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { DataSource, EntityManager } from 'typeorm';

/** Typed mock harness returned for standalone offline unit/contract tests. */
export interface BroadcastsTestHarness {
  readRepo: {
    listBroadcasts: jest.Mock;
    findById: jest.Mock;
    listTenants: jest.Mock;
    countActiveRecipients: jest.Mock;
  };
  writeRepo: {
    create: jest.Mock;
    update: jest.Mock;
  };
  lifecycleRepo: {
    softDelete: jest.Mock;
  };
  deliveryRepo: {
    queueDelivery: jest.Mock;
  };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  queryService: SuperadminBroadcastsQueryService;
  orchestrator: SuperadminBroadcastsOrchestratorService;
  queryController: SuperadminBroadcastsQueryController;
  commandController: SuperadminBroadcastsCommandController;
}

/** Builds isolated controllers + services with typed Jest mocks. */
export function createBroadcastsTestHarness(): BroadcastsTestHarness {
  const readRepo = {
    listBroadcasts: jest.fn(),
    findById: jest.fn(),
    listTenants: jest.fn(),
    countActiveRecipients: jest.fn(),
  };
  const writeRepo = { create: jest.fn(), update: jest.fn() };
  const lifecycleRepo = { softDelete: jest.fn() };
  const deliveryRepo = { queueDelivery: jest.fn() };
  const fakeManager = { query: jest.fn() } as unknown as EntityManager;
  const unitOfWork = {
    execute: jest.fn(
      async (_ds: DataSource, work: (s: { manager: EntityManager }) => Promise<unknown>) =>
        work({ manager: fakeManager }),
    ),
  };
  const idempotency = {
    executeOnce: jest.fn(
      async (
        _input: unknown,
        action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>,
      ) => {
        const res = await action();
        return { replayed: false, statusCode: res.statusCode, body: res.body };
      },
    ),
  };
  const masterDb = { getDataSource: jest.fn().mockResolvedValue({} as DataSource) };
  const queryService = new SuperadminBroadcastsQueryService(
    readRepo as unknown as SuperadminBroadcastsReadRepository,
  );
  const orchestrator = new SuperadminBroadcastsOrchestratorService(
    masterDb as unknown as MasterDataSourceProvider,
    unitOfWork as unknown as UnitOfWorkService,
    idempotency as unknown as IdempotencyService,
    writeRepo as unknown as SuperadminBroadcastsWriteRepository,
    lifecycleRepo as unknown as SuperadminBroadcastsLifecycleRepository,
    deliveryRepo as unknown as SuperadminBroadcastsDeliveryRepository,
  );
  return {
    readRepo,
    writeRepo,
    lifecycleRepo,
    deliveryRepo,
    unitOfWork,
    idempotency,
    queryService,
    orchestrator,
    queryController: new SuperadminBroadcastsQueryController(queryService),
    commandController: new SuperadminBroadcastsCommandController(orchestrator),
  };
}
