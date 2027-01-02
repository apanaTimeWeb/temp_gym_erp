// RESPONSIBILITY: Standalone NestJS test harness factory for members-directory (Gate 8).
// FLOW: Jest unit specs / offline harness -> instantiates controllers & services with mocked infra.

import { ManagerMembersDirectoryCommandController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-command.controller';
import { ManagerMembersDirectoryQueryController } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-query.controller';
import { ManagerMembersDirectoryAssignmentsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-assignments.repository';
import { ManagerMembersDirectoryLookupsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-lookups.repository';
import { ManagerMembersDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository';
import { ManagerMembersDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-write.repository';
import { ManagerMembersDirectoryOrchestratorService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-orchestrator.service';
import { ManagerMembersDirectoryPhotoService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-photo.service';
import { ManagerMembersDirectoryQueryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-query.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

export interface MembersDirectoryHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  aes: jest.Mocked<Pick<AesEncryptionService, 'encrypt' | 'decrypt'>>;
  readRepo: jest.Mocked<ManagerMembersDirectoryReadRepository>;
  lookupsRepo: jest.Mocked<ManagerMembersDirectoryLookupsRepository>;
  writeRepo: jest.Mocked<ManagerMembersDirectoryWriteRepository>;
  assignRepo: jest.Mocked<ManagerMembersDirectoryAssignmentsRepository>;
}

/** Instantiates isolated members-directory controllers and services. */
export function createMembersDirectoryTestHarness(deps: MembersDirectoryHarnessDeps): {
  queryService: ManagerMembersDirectoryQueryService;
  orchestrator: ManagerMembersDirectoryOrchestratorService;
  queryController: ManagerMembersDirectoryQueryController;
  commandController: ManagerMembersDirectoryCommandController;
} {
  const queryService = new ManagerMembersDirectoryQueryService(
    deps.tenantContext as unknown as TenantContextService,
    deps.readRepo,
    deps.lookupsRepo,
  );
  const orchestrator = new ManagerMembersDirectoryOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.aes as unknown as AesEncryptionService,
    deps.readRepo,
    deps.lookupsRepo,
    deps.writeRepo,
    deps.assignRepo,
    queryService,
  );
  const photoService = {
    uploadMemberPhoto: jest.fn(),
    getMemberPhoto: jest.fn(),
  } as unknown as ManagerMembersDirectoryPhotoService;
  return {
    queryService,
    orchestrator,
    queryController: new ManagerMembersDirectoryQueryController(queryService, photoService),
    commandController: new ManagerMembersDirectoryCommandController(orchestrator, photoService),
  };
}
