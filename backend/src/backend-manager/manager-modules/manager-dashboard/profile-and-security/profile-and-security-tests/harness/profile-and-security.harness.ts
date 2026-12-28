// RESPONSIBILITY: Standalone NestJS test harness factory for profile-and-security (Gate 8).
// FLOW: Jest unit specs / offline harness -> instantiates controllers + services + crypto with mocked infra.

import { ManagerProfileAndSecurityCommandController } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-controllers/manager-profile-and-security-command.controller';
import { ManagerProfileAndSecurityQueryController } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-controllers/manager-profile-and-security-query.controller';
import { ManagerProfileAndSecurityReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-read.repository';
import { ManagerProfileAndSecurityWriteRepository } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-repositories/manager-profile-and-security-write.repository';
import { ManagerProfileAndSecurityCryptoService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-crypto.service';
import { ManagerProfileAndSecurityOrchestratorService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-orchestrator.service';
import { ManagerProfileAndSecurityQueryService } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-services/manager-profile-and-security-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

export interface ProfileSecurityHarnessDeps {
  masterDb: jest.Mocked<Pick<MasterDataSourceProvider, 'getDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  readRepo: jest.Mocked<ManagerProfileAndSecurityReadRepository>;
  writeRepo: jest.Mocked<ManagerProfileAndSecurityWriteRepository>;
}

/** Instantiates isolated profile-and-security controllers, services, and real scrypt crypto helper. */
export function createProfileAndSecurityTestHarness(deps: ProfileSecurityHarnessDeps): {
  cryptoService: ManagerProfileAndSecurityCryptoService;
  queryService: ManagerProfileAndSecurityQueryService;
  orchestrator: ManagerProfileAndSecurityOrchestratorService;
  queryController: ManagerProfileAndSecurityQueryController;
  commandController: ManagerProfileAndSecurityCommandController;
} {
  const cryptoService = new ManagerProfileAndSecurityCryptoService();
  const queryService = new ManagerProfileAndSecurityQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
  );
  const orchestrator = new ManagerProfileAndSecurityOrchestratorService(
    deps.masterDb as unknown as MasterDataSourceProvider,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
    deps.writeRepo,
    cryptoService,
    queryService,
  );
  return {
    cryptoService,
    queryService,
    orchestrator,
    queryController: new ManagerProfileAndSecurityQueryController(queryService),
    commandController: new ManagerProfileAndSecurityCommandController(orchestrator),
  };
}
