// RESPONSIBILITY: Standalone NestJS testing harness verifying SecurityPermissionsManagementModule DI isolation.
// FLOW: Unit/contract specs -> createPermissionsManagementTestModule() -> stubbed 6 host infra providers only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { SecurityPermissionsManagementModule } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/security-permissions-management.module';

import type { TestingModule } from '@nestjs/testing';

/** Deterministic IDs shared by isolated unit specs and disposable DB seed helper. */
export const PERMS_HARNESS_IDS = {
  GYM_A: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  GYM_B: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  BRANCH_A1: '11111111-1111-4111-8111-111111111111',
  ACTOR_ADMIN: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  STAFF_MANAGER: '22222222-2222-4222-8222-222222222222',
  STAFF_ADMIN_SELF: '33333333-3333-4333-8333-333333333333',
  REQUEST_ID: '99999999-9999-4999-8999-999999999999',
  IDEM_KEY: '44444444-4444-4444-8444-444444444444',
} as const;

export interface PermissionsHarnessStubs {
  tenantContext: { getGymId: jest.Mock; getRequestId: jest.Mock; requireActor: jest.Mock };
  tenantDbManager: { getCurrentTenantDataSource: jest.Mock };
  masterDb: { getDataSource: jest.Mock };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock };
}

/** Compiles SecurityPermissionsManagementModule in isolation without booting monolith AppModule. */
export async function createPermissionsManagementTestModule(): Promise<{
  moduleRef: TestingModule;
  stubs: PermissionsHarnessStubs;
}> {
  const stubs: PermissionsHarnessStubs = {
    tenantContext: {
      getGymId: jest.fn(() => PERMS_HARNESS_IDS.GYM_A),
      getRequestId: jest.fn(() => PERMS_HARNESS_IDS.REQUEST_ID),
      requireActor: jest.fn(() => ({
        userId: PERMS_HARNESS_IDS.ACTOR_ADMIN,
        role: UserRole.ADMIN,
        deviceSessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        permVersion: 1,
      })),
    },
    tenantDbManager: { getCurrentTenantDataSource: jest.fn() },
    masterDb: { getDataSource: jest.fn() },
    unitOfWork: { execute: jest.fn() },
    idempotency: { executeOnce: jest.fn() },
    redisCache: {
      buildKey: jest.fn((ns: string, scope: string, id: string) => `cache:${ns}:${scope}:${id}`),
      get: jest.fn(async () => ({ status: 'MISS', value: null })),
      set: jest.fn(async () => undefined),
      delMany: jest.fn(async () => undefined),
    },
  };

  @Global()
  @Module({
    providers: [
      { provide: TenantContextService, useValue: stubs.tenantContext },
      { provide: TenantDataSourceManagerService, useValue: stubs.tenantDbManager },
      { provide: MasterDataSourceProvider, useValue: stubs.masterDb },
      { provide: UnitOfWorkService, useValue: stubs.unitOfWork },
      { provide: IdempotencyService, useValue: stubs.idempotency },
      { provide: RedisCacheService, useValue: stubs.redisCache },
    ],
    exports: [
      TenantContextService,
      TenantDataSourceManagerService,
      MasterDataSourceProvider,
      UnitOfWorkService,
      IdempotencyService,
      RedisCacheService,
    ],
  })
  class MockPermissionsHostInfraModule {}

  const moduleRef = await Test.createTestingModule({
    imports: [MockPermissionsHostInfraModule, SecurityPermissionsManagementModule],
  }).compile();

  return { moduleRef, stubs };
}
