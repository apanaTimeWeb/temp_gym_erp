// RESPONSIBILITY: Standalone NestJS testing harness for system-ops-overview offline specs (Gate 8).
// FLOW: Jest specs -> createOverviewTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import { SuperadminOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-controllers/superadmin-overview-query.controller';
import { SuperadminOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-repositories/superadmin-overview-read.repository';
import { SuperadminOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-services/superadmin-overview-query.service';

/** Compiles system-ops-overview TestingModule with deterministic stubs. */
export async function createOverviewTestHarness(overrides: {
  readRepo: Partial<SuperadminOverviewReadRepository>;
  redisClient?: Partial<RedisClientService>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminOverviewQueryController],
    providers: [
      SuperadminOverviewQueryService,
      { provide: SuperadminOverviewReadRepository, useValue: overrides.readRepo },
      {
        provide: RedisClientService,
        useValue: overrides.redisClient ?? {
          isEnabled: () => false,
          checkHealth: async () => ({ healthy: false, latencyMs: 0 }),
        },
      },
    ],
  }).compile();
}
