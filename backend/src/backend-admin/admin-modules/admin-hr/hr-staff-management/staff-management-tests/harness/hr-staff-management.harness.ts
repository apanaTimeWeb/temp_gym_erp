// RESPONSIBILITY: Standalone NestJS testing harness verifying HrStaffManagementModule DI isolation.
// FLOW: Unit/contract specs -> createHrStaffTestModule() -> stubbed 6 host infra providers only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { HrStaffManagementModule } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/hr-staff-management.module';

import type { TestingModule } from '@nestjs/testing';

export const HR_HARNESS_IDS = {
  GYM_A: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  GYM_B: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  BRANCH_A: '11111111-1111-4111-8111-111111111111',
  BRANCH_B: '55555555-5555-4555-8555-555555555555',
  STAFF_1: '22222222-2222-4222-8222-222222222222',
  ACTOR_ADMIN: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  REQUEST_ID: '99999999-9999-4999-8999-999999999999',
  IDEM_KEY: '44444444-4444-4444-8444-444444444444',
} as const;

export interface HrHarnessStubs {
  tenantContext: { getGymId: jest.Mock; getRequestId: jest.Mock; requireActor: jest.Mock };
  tenantDbManager: { getCurrentTenantDataSource: jest.Mock };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  encryption: { encrypt: jest.Mock; decrypt: jest.Mock };
  redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock };
}

/** Compiles HrStaffManagementModule in isolation without monolith AppModule. */
export async function createHrStaffTestModule(): Promise<{ moduleRef: TestingModule; stubs: HrHarnessStubs }> {
  const stubs: HrHarnessStubs = {
    tenantContext: {
      getGymId: jest.fn(() => HR_HARNESS_IDS.GYM_A),
      getRequestId: jest.fn(() => HR_HARNESS_IDS.REQUEST_ID),
      requireActor: jest.fn(() => ({
        userId: HR_HARNESS_IDS.ACTOR_ADMIN, role: UserRole.ADMIN,
        deviceSessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', permVersion: 1,
      })),
    },
    tenantDbManager: { getCurrentTenantDataSource: jest.fn() },
    unitOfWork: { execute: jest.fn() },
    idempotency: { executeOnce: jest.fn() },
    encryption: {
      encrypt: jest.fn((p: string) => `enc:v1:${p}`),
      decrypt: jest.fn((c: string) => c.replace(/^enc:v1:/, '')),
    },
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
      { provide: UnitOfWorkService, useValue: stubs.unitOfWork },
      { provide: IdempotencyService, useValue: stubs.idempotency },
      { provide: AesEncryptionService, useValue: stubs.encryption },
      { provide: RedisCacheService, useValue: stubs.redisCache },
    ],
    exports: [
      TenantContextService, TenantDataSourceManagerService, UnitOfWorkService,
      IdempotencyService, AesEncryptionService, RedisCacheService,
    ],
  })
  class MockHrHostInfraModule {}

  const moduleRef = await Test.createTestingModule({
    imports: [MockHrHostInfraModule, HrStaffManagementModule],
  }).compile();

  return { moduleRef, stubs };
}
