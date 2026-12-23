// RESPONSIBILITY: Standalone NestJS testing harness for system-ops-infrastructure offline specs (Gate 8).
// FLOW: Jest specs -> createInfrastructureTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { MetricsService } from '@/infrastructure/metrics/metrics.service';
import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import { SuperadminInfrastructureQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-controllers/superadmin-infrastructure-query.controller';
import { SuperadminInfrastructureReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-repositories/superadmin-infrastructure-read.repository';
import { SuperadminInfrastructureQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-services/superadmin-infrastructure-query.service';

/** Compiles system-ops-infrastructure TestingModule with deterministic stubs. */
export async function createInfrastructureTestHarness(overrides: {
  readRepo: Partial<SuperadminInfrastructureReadRepository>;
  redisClient?: Partial<RedisClientService>;
  metricsService?: Partial<MetricsService>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminInfrastructureQueryController],
    providers: [
      SuperadminInfrastructureQueryService,
      { provide: SuperadminInfrastructureReadRepository, useValue: overrides.readRepo },
      {
        provide: RedisClientService,
        useValue: overrides.redisClient ?? {
          isEnabled: () => false,
          checkHealth: async () => ({ healthy: true, detail: 'Redis disabled (non-prod noop)' }),
        },
      },
      {
        provide: MetricsService,
        useValue: overrides.metricsService ?? {
          getMetricsSnapshot: async () => '',
        },
      },
    ],
  }).compile();
}
