// RESPONSIBILITY: Standalone NestJS testing harness verifying real AuditComplianceDashboardModule DI isolation (Gate 8).
// FLOW: Contract spec -> createAuditComplianceDashboardTestModule() -> @Global() stub DB provider only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AuditComplianceDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/audit-compliance-dashboard.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [{ provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } }],
  exports: [MasterDataSourceProvider],
})
class MockComplianceHostInfraModule {}

/** Builds an isolated TestingModule importing AuditComplianceDashboardModule with stubbed DB provider only. */
export async function createAuditComplianceDashboardTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockComplianceHostInfraModule, AuditComplianceDashboardModule],
  }).compile();
}
