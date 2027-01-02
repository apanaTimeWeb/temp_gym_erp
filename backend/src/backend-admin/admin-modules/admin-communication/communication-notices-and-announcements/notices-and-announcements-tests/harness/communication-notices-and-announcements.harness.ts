// RESPONSIBILITY: Standalone DI testing harness stubbing the 5 host core slots + split repos for communication-notices-and-announcements.
// FLOW: Unit specs -> createCommNoticesHarness() -> isolated NestJS TestingModule.

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminCommNoticesCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-controllers/admin-communication-notices-and-announcements-command.controller';
import { AdminCommNoticesQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-controllers/admin-communication-notices-and-announcements-query.controller';
import { AdminCommNoticesReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/admin-communication-notices-and-announcements-read.repository';
import { AdminCommNoticesWriteRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/admin-communication-notices-and-announcements-write.repository';
import { AdminCommNoticesOrchestratorService } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-services/admin-communication-notices-and-announcements-orchestrator.service';
import { AdminCommNoticesQueryService } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-services/admin-communication-notices-and-announcements-query.service';
import {
  FIXTURE_ANN_ID,
  FIXTURE_GYM_ID,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-tests/fixtures/admin-communication-notices-and-announcements-mock-scenarios';

export interface CommNoticesHarness {
  readonly queryController: AdminCommNoticesQueryController;
  readonly commandController: AdminCommNoticesCommandController;
  readonly readRepo: {
    findActiveBranchesByIds: jest.Mock;
    findAllActiveBranches: jest.Mock;
    findById: jest.Mock;
    findPaginated: jest.Mock;
    aggregateKpis: jest.Mock;
  };
  readonly writeRepo: {
    insertAnnouncement: jest.Mock;
    lockById: jest.Mock;
    updateAnnouncement: jest.Mock;
    softDeleteAnnouncement: jest.Mock;
    setPinned: jest.Mock;
    findTenantRecipientUserIds: jest.Mock;
    insertNotificationsFanOut: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  readonly idempotency: { executeOnce: jest.Mock };
  readonly redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock };
}

export async function createCommNoticesHarness(gymId: string = FIXTURE_GYM_ID): Promise<CommNoticesHarness> {
  const afterCommitHooks: Array<() => Promise<void> | void> = [];
  const readRepo = {
    findActiveBranchesByIds: jest.fn().mockResolvedValue([]),
    findAllActiveBranches: jest.fn().mockResolvedValue([]),
    findById: jest.fn().mockResolvedValue(null),
    findPaginated: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
    aggregateKpis: jest.fn().mockResolvedValue(undefined),
  };
  const writeRepo = {
    insertAnnouncement: jest.fn().mockResolvedValue(FIXTURE_ANN_ID),
    lockById: jest.fn().mockResolvedValue(null),
    updateAnnouncement: jest.fn().mockResolvedValue(undefined),
    softDeleteAnnouncement: jest.fn().mockResolvedValue(undefined),
    setPinned: jest.fn().mockResolvedValue(undefined),
    findTenantRecipientUserIds: jest.fn().mockResolvedValue([]),
    insertNotificationsFanOut: jest.fn().mockResolvedValue(0),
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
      const res = await work({ manager: {}, onAfterCommit: (h) => afterCommitHooks.push(h) });
      for (const h of afterCommitHooks) await h();
      return res;
    }),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminCommNoticesQueryController, AdminCommNoticesCommandController],
    providers: [
      AdminCommNoticesQueryService,
      AdminCommNoticesOrchestratorService,
      { provide: AdminCommNoticesReadRepository, useValue: readRepo },
      { provide: AdminCommNoticesWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-ann' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryController: moduleRef.get(AdminCommNoticesQueryController),
    commandController: moduleRef.get(AdminCommNoticesCommandController),
    readRepo,
    writeRepo,
    idempotency,
    redisCache,
  };
}
