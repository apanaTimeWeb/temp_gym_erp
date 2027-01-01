// RESPONSIBILITY: Standalone NestJS testing harness factory for business-settings (Gate 8).
// FLOW: Unit tests / offline harness -> builds query + command controllers/services with mocked core slots.

import { ManagerBusinessSettingsCommandController } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-controllers/manager-business-settings-command.controller';
import { ManagerBusinessSettingsQueryController } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-controllers/manager-business-settings-query.controller';
import { ManagerBusinessSettingsReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-read.repository';
import { ManagerBusinessSettingsWriteRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-write.repository';
import { ManagerBusinessSettingsOrchestratorService } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-services/manager-business-settings-orchestrator.service';
import { ManagerBusinessSettingsQueryService } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-services/manager-business-settings-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface BusinessSettingsHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
  readRepo: jest.Mocked<ManagerBusinessSettingsReadRepository>;
  writeRepo: jest.Mocked<ManagerBusinessSettingsWriteRepository>;
}

/** Instantiates isolated query + command controllers and services for deterministic testing. */
export function createBusinessSettingsTestHarness(deps: BusinessSettingsHarnessDeps): {
  queryService: ManagerBusinessSettingsQueryService;
  orchestrator: ManagerBusinessSettingsOrchestratorService;
  queryController: ManagerBusinessSettingsQueryController;
  commandController: ManagerBusinessSettingsCommandController;
} {
  const queryService = new ManagerBusinessSettingsQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
    deps.redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new ManagerBusinessSettingsOrchestratorService(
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
    queryController: new ManagerBusinessSettingsQueryController(queryService),
    commandController: new ManagerBusinessSettingsCommandController(orchestrator),
  };
}
