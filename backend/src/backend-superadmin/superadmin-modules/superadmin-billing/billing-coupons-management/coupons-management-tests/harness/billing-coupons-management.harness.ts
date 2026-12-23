// RESPONSIBILITY: Standalone NestJS testing harness verifying BillingCouponsManagementModule DI isolation (Gate 8).
// FLOW: Contract spec -> createBillingCouponsTestModule() -> @Global() stub infra providers only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { BillingCouponsManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/billing-coupons-management.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [
    { provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } },
    { provide: UnitOfWorkService, useValue: { execute: jest.fn() } },
    { provide: IdempotencyService, useValue: { executeOnce: jest.fn() } },
    { provide: TenantContextService, useValue: { getRequestId: () => 'req-test-id' } },
  ],
  exports: [MasterDataSourceProvider, UnitOfWorkService, IdempotencyService, TenantContextService],
})
class MockCouponsHostInfraModule {}

/** Builds an isolated TestingModule importing BillingCouponsManagementModule with stubbed core infra only. */
export async function createBillingCouponsTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockCouponsHostInfraModule, BillingCouponsManagementModule],
  }).compile();
}
