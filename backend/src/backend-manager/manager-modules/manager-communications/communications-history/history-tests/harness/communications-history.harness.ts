// RESPONSIBILITY: Standalone NestJS testing harness factory for communications-history (Gate 8).
// FLOW: Unit tests / offline harness -> builds read-only controller + service with mocked core slots.

import { ManagerCommHistoryQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-controllers/manager-communications-history-query.controller';
import { ManagerCommHistoryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-repositories/manager-communications-history-read.repository';
import { ManagerCommHistoryQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-services/manager-communications-history-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface HistoryHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
  readRepo: jest.Mocked<ManagerCommHistoryReadRepository>;
}

/** Instantiates isolated read-only controller and service for deterministic testing. */
export function createHistoryTestHarness(deps: HistoryHarnessDeps): {
  queryService: ManagerCommHistoryQueryService;
  queryController: ManagerCommHistoryQueryController;
} {
  const queryService = new ManagerCommHistoryQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
    deps.redisCache as unknown as RedisCacheService,
  );
  return {
    queryService,
    queryController: new ManagerCommHistoryQueryController(queryService),
  };
}
