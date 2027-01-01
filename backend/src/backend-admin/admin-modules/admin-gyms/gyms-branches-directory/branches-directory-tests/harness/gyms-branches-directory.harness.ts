// RESPONSIBILITY: Standalone NestJS testing harness verifying GymsBranchesDirectoryModule DI isolation (Gate 8).
// FLOW: Contract spec -> createGymsBranchesDirectoryTestModule() -> stubbed core infra providers only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { GymsBranchesDirectoryModule } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/gyms-branches-directory.module';

import type { TestingModule } from '@nestjs/testing';

/** Default deterministic tenant UUIDs used by isolated harness and unit specs. */
export const HARNESS_TENANT_IDS = {
  GYM_A: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  GYM_B: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  BRANCH_A1: '11111111-1111-4111-8111-111111111111',
} as const;

@Global()
@Module({
  providers: [
    {
      provide: TenantContextService,
      useValue: {
        getGymId: jest.fn(() => HARNESS_TENANT_IDS.GYM_A),
        getRequestId: jest.fn(() => '99999999-9999-4999-8999-999999999999'),
        requireActor: jest.fn(() => ({ userId: 'u-1', role: 'ADMIN', gymId: HARNESS_TENANT_IDS.GYM_A })),
      },
    },
    { provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } },
    { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
    { provide: UnitOfWorkService, useValue: { execute: jest.fn() } },
    { provide: IdempotencyService, useValue: { executeOnce: jest.fn() } },
  ],
  exports: [
    TenantContextService,
    MasterDataSourceProvider,
    TenantDataSourceManagerService,
    UnitOfWorkService,
    IdempotencyService,
  ],
})
class MockBranchesHostInfraModule {}

/** Compiles `GymsBranchesDirectoryModule` in total isolation without booting the monolith root AppModule. */
export async function createGymsBranchesDirectoryTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockBranchesHostInfraModule, GymsBranchesDirectoryModule],
  }).compile();
}
