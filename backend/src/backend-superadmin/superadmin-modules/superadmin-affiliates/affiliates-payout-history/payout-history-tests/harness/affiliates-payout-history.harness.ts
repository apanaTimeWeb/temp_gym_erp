// RESPONSIBILITY: Standalone NestJS testing harness verifying real AffiliatesPayoutHistoryModule DI isolation (Gate 8).
// FLOW: Contract spec -> createAffiliatesPayoutHistoryTestModule() -> @Global() mock host provider, zero sibling imports.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AffiliatesPayoutHistoryModule } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/affiliates-payout-history.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [{ provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } }],
  exports: [MasterDataSourceProvider],
})
class MockPayoutHistoryHostInfraModule {}

/** Builds an isolated TestingModule importing the real AffiliatesPayoutHistoryModule with stubbed DB provider only. */
export async function createAffiliatesPayoutHistoryTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockPayoutHistoryHostInfraModule, AffiliatesPayoutHistoryModule],
  }).compile();
}
