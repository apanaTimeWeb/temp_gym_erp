// RESPONSIBILITY: Standalone NestJS testing harness verifying SettingsManagementModule DI isolation (Gate 8).
// FLOW: Unit/contract specs -> createSettingsManagementTestModule() -> stubbed 7 host infra providers only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { SettingsManagementModule } from '@/backend-admin/admin-modules/admin-settings/settings-management/settings-management.module';

import type { TestingModule } from '@nestjs/testing';

/** Deterministic IDs shared by unit tests and test seeds (zero real tenant data). */
export const SETTINGS_HARNESS_IDS = {
  GYM_A: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  GYM_B: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  ACTOR_ADMIN: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  REQUEST_ID: '99999999-9999-4999-8999-999999999999',
  IDEMPOTENCY_KEY_1: '11111111-1111-4111-8111-111111111111',
} as const;

export interface SettingsHarnessStubs {
  tenantContext: {
    getGymId: jest.Mock;
    getRequestId: jest.Mock;
    requireActor: jest.Mock;
  };
  tenantDbManager: { getCurrentTenantDataSource: jest.Mock };
  masterDb: { getDataSource: jest.Mock };
  unitOfWork: { execute: jest.Mock };
  idempotency: { executeOnce: jest.Mock };
  encryption: { encrypt: jest.Mock; decrypt: jest.Mock };
  redisCache: {
    buildKey: jest.Mock;
    get: jest.Mock;
    set: jest.Mock;
    delMany: jest.Mock;
  };
}

/** Creates an isolated TestingModule without booting monolith AppModule. */
export async function createSettingsManagementTestModule(
  overrides: Partial<SettingsHarnessStubs> = {},
): Promise<{ moduleRef: TestingModule; stubs: SettingsHarnessStubs }> {
  const stubs: SettingsHarnessStubs = {
    tenantContext: overrides.tenantContext ?? {
      getGymId: jest.fn(() => SETTINGS_HARNESS_IDS.GYM_A),
      getRequestId: jest.fn(() => SETTINGS_HARNESS_IDS.REQUEST_ID),
      requireActor: jest.fn(() => ({
        userId: SETTINGS_HARNESS_IDS.ACTOR_ADMIN,
        role: UserRole.ADMIN,
        deviceSessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        permVersion: 1,
      })),
    },
    tenantDbManager: overrides.tenantDbManager ?? { getCurrentTenantDataSource: jest.fn() },
    masterDb: overrides.masterDb ?? { getDataSource: jest.fn() },
    unitOfWork: overrides.unitOfWork ?? { execute: jest.fn() },
    idempotency: overrides.idempotency ?? { executeOnce: jest.fn() },
    encryption: overrides.encryption ?? {
      encrypt: jest.fn((plain: string) => `enc:v1:${plain}`),
      decrypt: jest.fn((cipher: string) => cipher.replace(/^enc:v1:/, '')),
    },
    redisCache: overrides.redisCache ?? {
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
      { provide: AesEncryptionService, useValue: stubs.encryption },
      { provide: RedisCacheService, useValue: stubs.redisCache },
    ],
    exports: [
      TenantContextService,
      TenantDataSourceManagerService,
      MasterDataSourceProvider,
      UnitOfWorkService,
      IdempotencyService,
      AesEncryptionService,
      RedisCacheService,
    ],
  })
  class MockSettingsHostInfraModule {}

  const moduleRef = await Test.createTestingModule({
    imports: [MockSettingsHostInfraModule, SettingsManagementModule],
  }).compile();

  return { moduleRef, stubs };
}
