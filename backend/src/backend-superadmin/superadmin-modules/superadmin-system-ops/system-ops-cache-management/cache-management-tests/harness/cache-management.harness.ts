// RESPONSIBILITY: Standalone NestJS testing harness for system-ops-cache-management offline specs (Gate 8).
// FLOW: Jest specs -> createCacheManagementTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import { SuperadminCacheManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-controllers/superadmin-cache-management-command.controller';
import { SuperadminCacheManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-controllers/superadmin-cache-management-query.controller';
import { SuperadminCacheManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-repositories/superadmin-cache-management-read.repository';
import { SuperadminCacheManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-repositories/superadmin-cache-management-write.repository';
import { SuperadminCacheManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-orchestrator.service';
import { SuperadminCacheManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-query.service';

/** Compiles system-ops-cache-management TestingModule with deterministic stubs. */
export async function createCacheManagementTestHarness(overrides: {
  readRepo: Partial<SuperadminCacheManagementReadRepository>;
  writeRepo: Partial<SuperadminCacheManagementWriteRepository>;
  redisClient?: Partial<RedisClientService>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      SuperadminCacheManagementQueryController,
      SuperadminCacheManagementCommandController,
    ],
    providers: [
      SuperadminCacheManagementQueryService,
      SuperadminCacheManagementOrchestratorService,
      { provide: SuperadminCacheManagementReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminCacheManagementWriteRepository, useValue: overrides.writeRepo },
      {
        provide: RedisClientService,
        useValue: overrides.redisClient ?? { getClient: async () => null },
      },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: async () => ({}) } },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: async (_input: unknown, fn: () => Promise<unknown>) => ({
            replayed: false,
            ...((await fn()) as { statusCode: number; body: Record<string, unknown> }),
          }),
        },
      },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: async (
            _ds: unknown,
            fn: (s: { manager: object; onAfterCommit: () => void }) => Promise<unknown>,
          ) => fn({ manager: {}, onAfterCommit: () => undefined }),
        },
      },
      {
        provide: TenantContextService,
        useValue: {
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442899',
          requireActor: () => ({
            userId: '99000000-0000-4000-8000-000000002881',
            role: UserRole.SUPERADMIN,
          }),
        },
      },
    ],
  }).compile();
}
