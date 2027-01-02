// RESPONSIBILITY: Registers controller, query service, and concern-split repositories for finance-payouts-management (Rules 0A.2, 0E).
// FLOW: AdminFinanceModule imports FinancePayoutsManagementModule -> mounts /api/v1/admin/payouts*.

import { Module } from '@nestjs/common';

import { AdminFinancePayoutsManagementCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-controllers/admin-finance-payouts-management-command.controller';
import { AdminFinancePayoutsManagementQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-controllers/admin-finance-payouts-management-query.controller';
import { AdminFinancePayoutsManagementPnlReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/admin-finance-payouts-management-pnl-read.repository';
import { AdminFinancePayoutsManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/admin-finance-payouts-management-read.repository';
import { AdminFinancePayoutsManagementCommandService } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-services/admin-finance-payouts-management-command.service';
import { AdminFinancePayoutsManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-services/admin-finance-payouts-management-query.service';

/** Autonomous sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminFinancePayoutsManagementQueryController, AdminFinancePayoutsManagementCommandController],
  providers: [
    AdminFinancePayoutsManagementReadRepository,
    AdminFinancePayoutsManagementPnlReadRepository,
    AdminFinancePayoutsManagementQueryService,
    AdminFinancePayoutsManagementCommandService,
  ],
})
export class FinancePayoutsManagementModule {}
