// RESPONSIBILITY: Standalone NestJS testing harness factory for notifications-inbox (Gate 8).
// FLOW: Unit tests / offline harness -> builds query + command controllers/services with mocked core slots.

import { ManagerNotifsInboxCommandController } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-controllers/manager-notifications-inbox-command.controller';
import { ManagerNotifsInboxQueryController } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-controllers/manager-notifications-inbox-query.controller';
import { ManagerNotifsInboxReadRepository } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-repositories/manager-notifications-inbox-read.repository';
import { ManagerNotifsInboxWriteRepository } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-repositories/manager-notifications-inbox-write.repository';
import { ManagerNotifsInboxOrchestratorService } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-services/manager-notifications-inbox-orchestrator.service';
import { ManagerNotifsInboxQueryService } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-services/manager-notifications-inbox-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface NotifsInboxHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
  readRepo: jest.Mocked<ManagerNotifsInboxReadRepository>;
  writeRepo: jest.Mocked<ManagerNotifsInboxWriteRepository>;
}

/** Instantiates isolated query + command controllers and services for deterministic testing. */
export function createNotifsInboxTestHarness(deps: NotifsInboxHarnessDeps): {
  queryService: ManagerNotifsInboxQueryService;
  orchestrator: ManagerNotifsInboxOrchestratorService;
  queryController: ManagerNotifsInboxQueryController;
  commandController: ManagerNotifsInboxCommandController;
} {
  const queryService = new ManagerNotifsInboxQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
    deps.redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new ManagerNotifsInboxOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.redisCache as unknown as RedisCacheService,
    deps.writeRepo,
  );
  return {
    queryService,
    orchestrator,
    queryController: new ManagerNotifsInboxQueryController(queryService),
    commandController: new ManagerNotifsInboxCommandController(orchestrator),
  };
}
