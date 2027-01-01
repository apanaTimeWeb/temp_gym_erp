// RESPONSIBILITY: Provides standalone offline dependency harness for communication-messaging-center tests (Rule 0I Gate 4).
// FLOW: Unit & Contract specs -> createMessagingTestHarness() -> zero live DB/Redis required.

import { SuperadminMessagingCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-controllers/superadmin-messaging-center-command.controller';
import { SuperadminMessagingQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-controllers/superadmin-messaging-center-query.controller';
import { SuperadminMessagingOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-orchestrator.service';
import { SuperadminMessagingQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-services/superadmin-messaging-center-query.service';

import type { SuperadminMessagingReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-read.repository';
import type { SuperadminMessagingWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-write.repository';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { DataSource, EntityManager } from 'typeorm';

/** Typed mock harness returned for standalone offline unit/contract tests. */
export interface MessagingTestHarness {
  readRepo: { listMessages: jest.Mock; listTenants: jest.Mock };
  writeRepo: { queueMessage: jest.Mock };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  queryService: SuperadminMessagingQueryService;
  orchestrator: SuperadminMessagingOrchestratorService;
  queryController: SuperadminMessagingQueryController;
  commandController: SuperadminMessagingCommandController;
}

/** Builds isolated controllers + services with typed Jest mocks. */
export function createMessagingTestHarness(): MessagingTestHarness {
  const readRepo = { listMessages: jest.fn(), listTenants: jest.fn() };
  const writeRepo = { queueMessage: jest.fn() };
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
  const queryService = new SuperadminMessagingQueryService(
    readRepo as unknown as SuperadminMessagingReadRepository,
  );
  const orchestrator = new SuperadminMessagingOrchestratorService(
    masterDb as unknown as MasterDataSourceProvider,
    unitOfWork as unknown as UnitOfWorkService,
    idempotency as unknown as IdempotencyService,
    writeRepo as unknown as SuperadminMessagingWriteRepository,
  );
  return {
    readRepo,
    writeRepo,
    unitOfWork,
    idempotency,
    queryService,
    orchestrator,
    queryController: new SuperadminMessagingQueryController(queryService),
    commandController: new SuperadminMessagingCommandController(orchestrator),
  };
}
