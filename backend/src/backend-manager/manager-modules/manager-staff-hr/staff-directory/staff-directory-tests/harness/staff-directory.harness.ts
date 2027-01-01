// RESPONSIBILITY: Standalone NestJS test harness factory for staff-directory (Gate 8).
// FLOW: Jest unit specs -> instantiates query/command controllers & services with mocked infra.

import { ManagerStaffDirectoryCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-command.controller';
import { ManagerStaffDirectoryQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-controllers/manager-staff-directory-query.controller';
import { ManagerStaffDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-read.repository';
import { ManagerStaffDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-write.repository';
import { ManagerStaffDirectoryOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-orchestrator.service';
import { ManagerStaffDirectoryQueryService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

export interface StaffDirectoryHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  encryption: jest.Mocked<Pick<AesEncryptionService, 'encrypt'>>;
  readRepo: jest.Mocked<ManagerStaffDirectoryReadRepository>;
  writeRepo: jest.Mocked<ManagerStaffDirectoryWriteRepository>;
}

export function createStaffDirectoryTestHarness(deps: StaffDirectoryHarnessDeps): {
  queryService: ManagerStaffDirectoryQueryService;
  orchestrator: ManagerStaffDirectoryOrchestratorService;
  queryController: ManagerStaffDirectoryQueryController;
  commandController: ManagerStaffDirectoryCommandController;
} {
  const queryService = new ManagerStaffDirectoryQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
  );
  const orchestrator = new ManagerStaffDirectoryOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.encryption as unknown as AesEncryptionService,
    deps.readRepo,
    deps.writeRepo,
  );
  return {
    queryService,
    orchestrator,
    queryController: new ManagerStaffDirectoryQueryController(queryService),
    commandController: new ManagerStaffDirectoryCommandController(orchestrator),
  };
}
