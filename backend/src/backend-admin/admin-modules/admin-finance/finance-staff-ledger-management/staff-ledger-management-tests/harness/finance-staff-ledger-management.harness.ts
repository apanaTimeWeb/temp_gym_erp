// RESPONSIBILITY: Standalone NestJS DI test harness mounting FinanceStaffLedgerManagement query controller with stubbed infra.
// FLOW: Unit tests -> createStaffLedgerHarness() -> isolated controller/service invocation.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinanceStaffLedgerManagementQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-controllers/admin-finance-staff-ledger-management-query.controller';
import { AdminFinanceStaffLedgerManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/admin-finance-staff-ledger-management-read.repository';
import { AdminFinanceStaffLedgerManagementSummaryReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/admin-finance-staff-ledger-management-summary-read.repository';
import { AdminFinanceStaffLedgerManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-services/admin-finance-staff-ledger-management-query.service';

export interface StaffLedgerHarness {
  readonly moduleRef: TestingModule;
  readonly queryController: AdminFinanceStaffLedgerManagementQueryController;
}

export interface StaffLedgerHarnessOverrides {
  readonly tenantContext?: Partial<TenantContextService>;
  readonly ledgerRepo?: Partial<AdminFinanceStaffLedgerManagementReadRepository>;
  readonly summaryRepo?: Partial<AdminFinanceStaffLedgerManagementSummaryReadRepository>;
  readonly redisCache?: Partial<RedisCacheService>;
}

/** Compiles an isolated DI graph for `admin-finance/finance-staff-ledger-management`. */
export async function createStaffLedgerHarness(
  overrides: StaffLedgerHarnessOverrides,
): Promise<StaffLedgerHarness> {
  const moduleRef = await Test.createTestingModule({
    controllers: [AdminFinanceStaffLedgerManagementQueryController],
    providers: [
      AdminFinanceStaffLedgerManagementQueryService,
      { provide: TenantContextService, useValue: overrides.tenantContext ?? {} },
      { provide: AdminFinanceStaffLedgerManagementReadRepository, useValue: overrides.ledgerRepo ?? {} },
      { provide: AdminFinanceStaffLedgerManagementSummaryReadRepository, useValue: overrides.summaryRepo ?? {} },
      { provide: RedisCacheService, useValue: overrides.redisCache ?? {} },
    ],
  }).compile();

  return {
    moduleRef,
    queryController: moduleRef.get(AdminFinanceStaffLedgerManagementQueryController),
  };
}
