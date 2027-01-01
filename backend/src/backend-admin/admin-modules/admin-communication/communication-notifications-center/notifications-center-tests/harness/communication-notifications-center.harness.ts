// RESPONSIBILITY: Standalone DI testing harness stubbing the 5 host core slots + split repos for communication-notifications-center.
// FLOW: Unit specs -> createCommNotifsHarness() -> isolated NestJS TestingModule.

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminCommNotifsCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-controllers/admin-communication-notifications-center-command.controller';
import { AdminCommNotifsQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-controllers/admin-communication-notifications-center-query.controller';
import { AdminCommNotifsReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/admin-communication-notifications-center-read.repository';
import { AdminCommNotifsWriteRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/admin-communication-notifications-center-write.repository';
import { AdminCommNotifsOrchestratorService } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-services/admin-communication-notifications-center-orchestrator.service';
import { AdminCommNotifsQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-services/admin-communication-notifications-center-query.service';
import { FIXTURE_GYM_ID } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-tests/fixtures/admin-communication-notifications-center-mock-scenarios';

export interface CommNotifsHarness {
  readonly queryController: AdminCommNotifsQueryController;
  readonly commandController: AdminCommNotifsCommandController;
  readonly readRepo: { findByIdForRecipient: jest.Mock; findPaginated: jest.Mock };
  readonly writeRepo: {
    lockByIdForRecipient: jest.Mock;
    markReadIfUnread: jest.Mock;
    markAllUnreadRead: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  readonly idempotency: { executeOnce: jest.Mock };
  readonly redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock };
}

export async function createCommNotifsHarness(gymId: string = FIXTURE_GYM_ID): Promise<CommNotifsHarness> {
  const readRepo = {
    findByIdForRecipient: jest.fn().mockResolvedValue(null),
    findPaginated: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  };
  const writeRepo = {
    lockByIdForRecipient: jest.fn().mockResolvedValue(null),
    markReadIfUnread: jest.fn().mockResolvedValue(undefined),
    markAllUnreadRead: jest.fn().mockResolvedValue(0),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  };
  const idempotency = {
    executeOnce: jest.fn(async (_in: unknown, fn: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
      const out = await fn();
      return { replayed: false, statusCode: out.statusCode, body: out.body };
    }),
  };
  const redisCache = {
    buildKey: jest.fn((ns: string, tenant: string, suffix: string) => `cache:${ns}:${tenant}:${suffix}`),
    get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  };
  const unitOfWork = {
    execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (h: () => Promise<void> | void) => void }) => Promise<unknown>) => {
      const hooks: Array<() => Promise<void> | void> = [];
      const res = await work({ manager: {}, onAfterCommit: (h) => hooks.push(h) });
      for (const h of hooks) await h();
      return res;
    }),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminCommNotifsQueryController, AdminCommNotifsCommandController],
    providers: [
      AdminCommNotifsQueryService,
      AdminCommNotifsOrchestratorService,
      { provide: AdminCommNotifsReadRepository, useValue: readRepo },
      { provide: AdminCommNotifsWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-notif' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryController: moduleRef.get(AdminCommNotifsQueryController),
    commandController: moduleRef.get(AdminCommNotifsCommandController),
    readRepo,
    writeRepo,
    idempotency,
    redisCache,
  };
}
