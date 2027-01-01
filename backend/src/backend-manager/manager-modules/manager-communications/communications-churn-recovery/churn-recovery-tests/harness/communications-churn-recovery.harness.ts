// RESPONSIBILITY: Standalone NestJS testing harness factory for communications-churn-recovery (Gate 8).
// FLOW: Unit tests / offline harness -> builds CommunicationsChurnRecoveryModule dependencies with explicit mocked core slots.

import { ManagerCommChurnRecoveryCommandController } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-controllers/manager-communications-churn-recovery-command.controller';
import { ManagerCommChurnRecoveryQueryController } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-controllers/manager-communications-churn-recovery-query.controller';
import { ManagerCommChurnRecoveryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-read.repository';
import { ManagerCommChurnRecoveryWriteRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-write.repository';
import { ManagerCommChurnRecoveryOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-services/manager-communications-churn-recovery-orchestrator.service';
import { ManagerCommChurnRecoveryQueryService } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-services/manager-communications-churn-recovery-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface ChurnRecoveryHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set' | 'delMany'>>;
  readRepo: jest.Mocked<ManagerCommChurnRecoveryReadRepository>;
  writeRepo: jest.Mocked<ManagerCommChurnRecoveryWriteRepository>;
}

/** Instantiates isolated query + command controllers and services for fast deterministic testing. */
export function createChurnRecoveryTestHarness(deps: ChurnRecoveryHarnessDeps): {
  queryService: ManagerCommChurnRecoveryQueryService;
  orchestrator: ManagerCommChurnRecoveryOrchestratorService;
  queryController: ManagerCommChurnRecoveryQueryController;
  commandController: ManagerCommChurnRecoveryCommandController;
} {
  const queryService = new ManagerCommChurnRecoveryQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
    deps.redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new ManagerCommChurnRecoveryOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.redisCache as unknown as RedisCacheService,
    deps.readRepo,
    deps.writeRepo,
  );
  return {
    queryService,
    orchestrator,
    queryController: new ManagerCommChurnRecoveryQueryController(queryService),
    commandController: new ManagerCommChurnRecoveryCommandController(orchestrator),
  };
}
