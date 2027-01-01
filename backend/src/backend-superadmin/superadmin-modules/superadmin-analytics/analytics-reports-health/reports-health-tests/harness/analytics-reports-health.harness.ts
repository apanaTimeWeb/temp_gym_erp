// RESPONSIBILITY: Standalone NestJS testing harness verifying real AnalyticsReportsHealthModule DI isolation (Gate 8).
// FLOW: Contract spec -> createAnalyticsReportsHealthTestModule() -> @Global() stub DB provider only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AnalyticsReportsHealthModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/analytics-reports-health.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [{ provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } }],
  exports: [MasterDataSourceProvider],
})
class MockHealthHostInfraModule {}

/** Builds an isolated TestingModule importing AnalyticsReportsHealthModule with stubbed DB provider only. */
export async function createAnalyticsReportsHealthTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockHealthHostInfraModule, AnalyticsReportsHealthModule],
  }).compile();
}
