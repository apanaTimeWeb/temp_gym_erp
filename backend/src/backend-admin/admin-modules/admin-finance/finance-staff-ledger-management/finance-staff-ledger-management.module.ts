// RESPONSIBILITY: Registers controller, query service, and split read repositories for finance-staff-ledger-management (Rules 0A.2, 0E).
// FLOW: AdminFinanceModule imports FinanceStaffLedgerManagementModule -> mounts summary and staff/:id/ledger routes.

import { Module } from '@nestjs/common';

import { AdminFinanceStaffLedgerManagementQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-controllers/admin-finance-staff-ledger-management-query.controller';
import { AdminFinanceStaffLedgerManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/admin-finance-staff-ledger-management-read.repository';
import { AdminFinanceStaffLedgerManagementSummaryReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/admin-finance-staff-ledger-management-summary-read.repository';
import { AdminFinanceStaffLedgerManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-services/admin-finance-staff-ledger-management-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [AdminFinanceStaffLedgerManagementQueryController],
  providers: [
    AdminFinanceStaffLedgerManagementReadRepository,
    AdminFinanceStaffLedgerManagementSummaryReadRepository,
    AdminFinanceStaffLedgerManagementQueryService,
  ],
})
export class FinanceStaffLedgerManagementModule {}
