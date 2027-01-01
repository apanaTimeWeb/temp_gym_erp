// RESPONSIBILITY: Standalone NestJS testing harness verifying real AnalyticsReportsCancellationsModule DI isolation (Gate 8).
// FLOW: Contract spec -> createAnalyticsReportsCancellationsTestModule() -> @Global() stub DB provider only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AnalyticsReportsCancellationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/analytics-reports-cancellations.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [{ provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } }],
  exports: [MasterDataSourceProvider],
})
class MockCancellationsHostInfraModule {}

/** Builds an isolated TestingModule importing AnalyticsReportsCancellationsModule with stubbed DB provider only. */
export async function createAnalyticsReportsCancellationsTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockCancellationsHostInfraModule, AnalyticsReportsCancellationsModule],
  }).compile();
}
