// RESPONSIBILITY: 6-slot standalone DI harness for profile-overview unit tests (Rule 113).
// FLOW: Spec -> buildProfileOverviewHarness() -> isolated Query/Command Controllers & Services.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminProfileOverviewCommandController } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-controllers/admin-profile-overview-command.controller';
import { AdminProfileOverviewQueryController } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-controllers/admin-profile-overview-query.controller';
import { AdminProfileOverviewReadRepository } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-repositories/admin-profile-overview-read.repository';
import { AdminProfileOverviewWriteRepository } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-repositories/admin-profile-overview-write.repository';
import { AdminProfileOverviewCryptoService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-crypto.service';
import { AdminProfileOverviewOrchestratorService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-orchestrator.service';
import { AdminProfileOverviewQueryService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface ProfileOverviewHarness {
  readonly moduleRef: TestingModule;
  readonly queryController: AdminProfileOverviewQueryController;
  readonly commandController: AdminProfileOverviewCommandController;
  readonly queryService: AdminProfileOverviewQueryService;
  readonly orchestrator: AdminProfileOverviewOrchestratorService;
  readonly crypto: AdminProfileOverviewCryptoService;
  readonly readRepo: jest.Mocked<AdminProfileOverviewReadRepository>;
  readonly writeRepo: jest.Mocked<AdminProfileOverviewWriteRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set' | 'delMany'>>;
  readonly afterCommitFns: Array<() => Promise<unknown> | void>;
}

export async function buildProfileOverviewHarness(): Promise<ProfileOverviewHarness> {
  const afterCommitFns: Array<() => Promise<unknown> | void> = [];
  const readRepo = {
    findProfileByUserAndGym: jest.fn(),
    findCredentialsByUserAndGym: jest.fn(),
    findBranchName: jest.fn().mockResolvedValue('Downtown Main'),
  } as unknown as jest.Mocked<AdminProfileOverviewReadRepository>;

  const writeRepo = {
    updateProfile: jest.fn(),
    updatePasswordAndRevokeOtherSessions: jest.fn().mockResolvedValue(2),
  } as unknown as jest.Mocked<AdminProfileOverviewWriteRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set' | 'delMany'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminProfileOverviewQueryController, AdminProfileOverviewCommandController],
    providers: [
      AdminProfileOverviewCryptoService,
      AdminProfileOverviewQueryService,
      AdminProfileOverviewOrchestratorService,
      { provide: AdminProfileOverviewReadRepository, useValue: readRepo },
      { provide: AdminProfileOverviewWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', getRequestId: () => 'req-prof-1' } },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn().mockResolvedValue({}) } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, fn: (s: { manager: unknown; onAfterCommit: (cb: () => void) => void }) => Promise<unknown>) => {
            const res = await fn({ manager: {}, onAfterCommit: (cb) => afterCommitFns.push(cb) });
            for (const cb of afterCommitFns) await cb();
            return res;
          }),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(async (_ctx: unknown, fn: () => Promise<unknown>) => {
            const r = (await fn()) as { statusCode: number; body: unknown };
            return { replayed: false, ...r };
          }),
        },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    queryController: moduleRef.get(AdminProfileOverviewQueryController),
    commandController: moduleRef.get(AdminProfileOverviewCommandController),
    queryService: moduleRef.get(AdminProfileOverviewQueryService),
    orchestrator: moduleRef.get(AdminProfileOverviewOrchestratorService),
    crypto: moduleRef.get(AdminProfileOverviewCryptoService),
    readRepo,
    writeRepo,
    redisCache,
    afterCommitFns,
  };
}
