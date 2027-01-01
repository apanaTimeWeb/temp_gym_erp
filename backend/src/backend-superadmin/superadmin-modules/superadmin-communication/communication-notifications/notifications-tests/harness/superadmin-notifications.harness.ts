// RESPONSIBILITY: Provides standalone offline dependency harness for communication-notifications tests (Rule 0I Gate 4).
// FLOW: Unit & Contract specs -> createNotificationsTestHarness() -> zero live DB/Redis required.

import { SuperadminNotificationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-controllers/superadmin-notifications-command.controller';
import { SuperadminNotificationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-controllers/superadmin-notifications-query.controller';
import { SuperadminNotificationsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-services/superadmin-notifications-orchestrator.service';
import { SuperadminNotificationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-services/superadmin-notifications-query.service';

import type { SuperadminNotificationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-read.repository';
import type { SuperadminNotificationsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-write.repository';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { DataSource, EntityManager } from 'typeorm';

/** Typed mock harness returned for standalone offline unit/contract tests. */
export interface NotificationsTestHarness {
  readRepo: { listForUser: jest.Mock };
  writeRepo: { markRead: jest.Mock; markAllRead: jest.Mock };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  queryService: SuperadminNotificationsQueryService;
  orchestrator: SuperadminNotificationsOrchestratorService;
  queryController: SuperadminNotificationsQueryController;
  commandController: SuperadminNotificationsCommandController;
}

/** Builds isolated controllers + services with typed Jest mocks. */
export function createNotificationsTestHarness(): NotificationsTestHarness {
  const readRepo = { listForUser: jest.fn() };
  const writeRepo = { markRead: jest.fn(), markAllRead: jest.fn() };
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
  const queryService = new SuperadminNotificationsQueryService(
    readRepo as unknown as SuperadminNotificationsReadRepository,
  );
  const orchestrator = new SuperadminNotificationsOrchestratorService(
    masterDb as unknown as MasterDataSourceProvider,
    unitOfWork as unknown as UnitOfWorkService,
    idempotency as unknown as IdempotencyService,
    writeRepo as unknown as SuperadminNotificationsWriteRepository,
  );
  return {
    readRepo,
    writeRepo,
    unitOfWork,
    idempotency,
    queryService,
    orchestrator,
    queryController: new SuperadminNotificationsQueryController(queryService),
    commandController: new SuperadminNotificationsCommandController(orchestrator),
  };
}
