// RESPONSIBILITY: Standalone NestJS DI test harness mounting MembersDirectoryModule with stubbed core infra (zero external DB/Redis).
// FLOW: Unit tests -> createMembersDirectoryHarness() -> isolated controller/service invocation.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminMembersDirectoryQueryController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-query.controller';
import { AdminMembersDirectoryAnalyticsRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-analytics.repository';
import { AdminMembersDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-read.repository';
import { AdminMembersDirectoryQueryService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory-query.service';

export interface MembersDirectoryHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminMembersDirectoryQueryController;
  readonly service: AdminMembersDirectoryQueryService;
}

/** Overrides used to inject deterministic mocks in unit/harness tests. */
export interface MembersDirectoryHarnessOverrides {
  readonly tenantContext?: Partial<TenantContextService>;
  readonly tenantDbManager?: Partial<TenantDataSourceManagerService>;
  readonly unitOfWork?: Partial<UnitOfWorkService>;
  readonly readRepo?: Partial<AdminMembersDirectoryReadRepository>;
  readonly analyticsRepo?: Partial<AdminMembersDirectoryAnalyticsRepository>;
  readonly encryption?: Partial<AesEncryptionService>;
  readonly redisCache?: Partial<RedisCacheService>;
}

/** Compiles an isolated DI graph for `admin-members/members-directory`. */
export async function createMembersDirectoryHarness(
  overrides: MembersDirectoryHarnessOverrides,
): Promise<MembersDirectoryHarness> {
  const moduleRef = await Test.createTestingModule({
    controllers: [AdminMembersDirectoryQueryController],
    providers: [
      AdminMembersDirectoryQueryService,
      { provide: TenantContextService, useValue: overrides.tenantContext ?? {} },
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager ?? {} },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork ?? {} },
      { provide: AdminMembersDirectoryReadRepository, useValue: overrides.readRepo ?? {} },
      { provide: AdminMembersDirectoryAnalyticsRepository, useValue: overrides.analyticsRepo ?? {} },
      { provide: AesEncryptionService, useValue: overrides.encryption ?? {} },
      { provide: RedisCacheService, useValue: overrides.redisCache ?? {} },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminMembersDirectoryQueryController),
    service: moduleRef.get(AdminMembersDirectoryQueryService),
  };
}
