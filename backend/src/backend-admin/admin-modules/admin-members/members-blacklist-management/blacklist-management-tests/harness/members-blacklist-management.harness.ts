// RESPONSIBILITY: Standalone NestJS DI test harness mounting MembersBlacklistManagement controllers with stubbed infra.
// FLOW: Unit tests -> createBlacklistHarness() -> isolated controller/service/orchestrator invocation.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminMembersBlacklistManagementCommandController } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-controllers/admin-members-blacklist-management-command.controller';
import { AdminMembersBlacklistManagementQueryController } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-controllers/admin-members-blacklist-management-query.controller';
import { AdminMembersBlacklistManagementReadRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-read.repository';
import { AdminMembersBlacklistManagementWriteRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/admin-members-blacklist-management-write.repository';
import { AdminMembersBlacklistManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-services/admin-members-blacklist-management-orchestrator.service';
import { AdminMembersBlacklistManagementQueryService } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-services/admin-members-blacklist-management-query.service';

export interface BlacklistHarness {
  readonly moduleRef: TestingModule;
  readonly queryController: AdminMembersBlacklistManagementQueryController;
  readonly commandController: AdminMembersBlacklistManagementCommandController;
  readonly queryService: AdminMembersBlacklistManagementQueryService;
  readonly orchestrator: AdminMembersBlacklistManagementOrchestratorService;
}

export interface BlacklistHarnessOverrides {
  readonly tenantContext?: Partial<TenantContextService>;
  readonly tenantDbManager?: Partial<TenantDataSourceManagerService>;
  readonly unitOfWork?: Partial<UnitOfWorkService>;
  readonly idempotency?: Partial<IdempotencyService>;
  readonly readRepo?: Partial<AdminMembersBlacklistManagementReadRepository>;
  readonly writeRepo?: Partial<AdminMembersBlacklistManagementWriteRepository>;
  readonly redisCache?: Partial<RedisCacheService>;
}

/** Compiles an isolated DI graph for `admin-members/members-blacklist-management`. */
export async function createBlacklistHarness(
  overrides: BlacklistHarnessOverrides,
): Promise<BlacklistHarness> {
  const moduleRef = await Test.createTestingModule({
    controllers: [
      AdminMembersBlacklistManagementQueryController,
      AdminMembersBlacklistManagementCommandController,
    ],
    providers: [
      AdminMembersBlacklistManagementQueryService,
      AdminMembersBlacklistManagementOrchestratorService,
      { provide: TenantContextService, useValue: overrides.tenantContext ?? {} },
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager ?? {} },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork ?? {} },
      { provide: IdempotencyService, useValue: overrides.idempotency ?? {} },
      { provide: AdminMembersBlacklistManagementReadRepository, useValue: overrides.readRepo ?? {} },
      { provide: AdminMembersBlacklistManagementWriteRepository, useValue: overrides.writeRepo ?? {} },
      { provide: RedisCacheService, useValue: overrides.redisCache ?? {} },
    ],
  }).compile();

  return {
    moduleRef,
    queryController: moduleRef.get(AdminMembersBlacklistManagementQueryController),
    commandController: moduleRef.get(AdminMembersBlacklistManagementCommandController),
    queryService: moduleRef.get(AdminMembersBlacklistManagementQueryService),
    orchestrator: moduleRef.get(AdminMembersBlacklistManagementOrchestratorService),
  };
}
