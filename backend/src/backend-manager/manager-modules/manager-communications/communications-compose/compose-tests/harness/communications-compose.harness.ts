// RESPONSIBILITY: Standalone NestJS testing harness factory for communications-compose (Gate 8).
// FLOW: Unit tests / offline harness -> builds CommunicationsComposeModule controllers/services with mocked core slots.

import { ManagerCommComposeCommandController } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-controllers/manager-communications-compose-command.controller';
import { ManagerCommComposeQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-controllers/manager-communications-compose-query.controller';
import { ManagerCommComposeReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-read.repository';
import { ManagerCommComposeWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-write.repository';
import { ManagerCommComposeOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-services/manager-communications-compose-orchestrator.service';
import { ManagerCommComposeQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-services/manager-communications-compose-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface ComposeHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set' | 'delMany'>>;
  readRepo: jest.Mocked<ManagerCommComposeReadRepository>;
  writeRepo: jest.Mocked<ManagerCommComposeWriteRepository>;
}

/** Instantiates isolated query + command controllers and services for deterministic testing. */
export function createComposeTestHarness(deps: ComposeHarnessDeps): {
  queryService: ManagerCommComposeQueryService;
  orchestrator: ManagerCommComposeOrchestratorService;
  queryController: ManagerCommComposeQueryController;
  commandController: ManagerCommComposeCommandController;
} {
  const queryService = new ManagerCommComposeQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
    deps.redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new ManagerCommComposeOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.readRepo,
    deps.writeRepo,
  );
  return {
    queryService,
    orchestrator,
    queryController: new ManagerCommComposeQueryController(queryService),
    commandController: new ManagerCommComposeCommandController(orchestrator),
  };
}
