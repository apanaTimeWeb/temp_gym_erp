// RESPONSIBILITY: Standalone NestJS testing harness verifying GymsBranchesDirectoryModule DI isolation (Gate 8).
// FLOW: Contract spec -> createGymsBranchesDirectoryTestModule() -> stubbed TenantContext + TenantDataSourceManager only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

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
      },
    },
    {
      provide: TenantDataSourceManagerService,
      useValue: {
        getCurrentTenantDataSource: jest.fn(),
      },
    },
  ],
  exports: [TenantContextService, TenantDataSourceManagerService],
})
class MockBranchesHostInfraModule {}

/**
 * Compiles `GymsBranchesDirectoryModule` in total isolation without booting the monolith root AppModule.
 */
export async function createGymsBranchesDirectoryTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockBranchesHostInfraModule, GymsBranchesDirectoryModule],
  }).compile();
}
