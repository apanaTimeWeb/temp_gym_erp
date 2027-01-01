// RESPONSIBILITY: Standalone NestJS testing harness verifying real AnalyticsDashboardModule DI isolation (Gate 8).
// FLOW: Contract spec -> createAnalyticsDashboardTestModule() -> @Global() stub DB provider only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AnalyticsDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/analytics-dashboard.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [{ provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } }],
  exports: [MasterDataSourceProvider],
})
class MockAnalyticsHostInfraModule {}

/** Builds an isolated TestingModule importing AnalyticsDashboardModule with stubbed DB provider only. */
export async function createAnalyticsDashboardTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockAnalyticsHostInfraModule, AnalyticsDashboardModule],
  }).compile();
}
