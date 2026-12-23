// RESPONSIBILITY: Standalone NestJS testing harness factory verifying real AffiliatesManagementModule DI isolation (Gate 8).
// FLOW: Contract/harness spec -> createAffiliatesManagementTestModule() -> @Global() mock host contracts, zero sibling imports.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AffiliatesManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/affiliates-management.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [
    { provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } },
    { provide: UnitOfWorkService, useValue: { execute: jest.fn() } },
    { provide: IdempotencyService, useValue: { executeOnce: jest.fn() } },
    {
      provide: AesEncryptionService,
      useValue: {
        encrypt: jest.fn((value: string) => `enc:${value}`),
        decrypt: jest.fn((payload: string) => payload.replace(/^enc:/, '')),
      },
    },
    { provide: TenantContextService, useValue: { getRequestId: jest.fn(() => 'req-harness-aff') } },
  ],
  exports: [
    MasterDataSourceProvider,
    UnitOfWorkService,
    IdempotencyService,
    AesEncryptionService,
    TenantContextService,
  ],
})
class MockAffiliatesHostInfraModule {}

/** Builds an isolated TestingModule importing the real AffiliatesManagementModule with stubbed host infra only. */
export async function createAffiliatesManagementTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockAffiliatesHostInfraModule, AffiliatesManagementModule],
  }).compile();
}
