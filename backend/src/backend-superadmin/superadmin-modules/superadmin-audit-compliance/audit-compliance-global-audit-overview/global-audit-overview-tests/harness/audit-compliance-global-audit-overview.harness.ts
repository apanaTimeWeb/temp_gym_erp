// RESPONSIBILITY: Standalone NestJS testing harness verifying real AuditComplianceGlobalAuditOverviewModule DI isolation (Gate 8).
// FLOW: Contract spec -> createGlobalAuditTestModule() -> @Global() stub DB provider only.

import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AuditComplianceGlobalAuditOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/audit-compliance-global-audit-overview.module';

import type { TestingModule } from '@nestjs/testing';

@Global()
@Module({
  providers: [{ provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn() } }],
  exports: [MasterDataSourceProvider],
})
class MockGlobalAuditHostInfraModule {}

/** Builds an isolated TestingModule importing AuditComplianceGlobalAuditOverviewModule with stubbed DB provider only. */
export async function createGlobalAuditTestModule(): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [MockGlobalAuditHostInfraModule, AuditComplianceGlobalAuditOverviewModule],
  }).compile();
}
