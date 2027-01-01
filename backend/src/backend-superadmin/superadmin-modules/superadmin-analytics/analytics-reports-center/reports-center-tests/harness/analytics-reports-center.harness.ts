// RESPONSIBILITY: Standalone NestJS testing harness verifying real AnalyticsReportsCenterModule DI isolation (Gate 8).
// FLOW: Contract spec -> createAnalyticsReportsCenterTestModule() -> @Global() stub DB provider only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AnalyticsReportsCenterModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/analytics-reports-center.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [{ provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } }],
  exports: [MasterDataSourceProvider],
})
class MockReportsCenterHostInfraModule {}

/** Builds an isolated TestingModule importing AnalyticsReportsCenterModule with stubbed DB provider only. */
export async function createAnalyticsReportsCenterTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockReportsCenterHostInfraModule, AnalyticsReportsCenterModule],
  }).compile();
}
