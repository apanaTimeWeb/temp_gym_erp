// RESPONSIBILITY: Registers controller, query service, and read repository for finance-payments (Rules 0A.2, 0E).
// FLOW: AdminFinanceModule imports FinancePaymentsModule -> mounts /api/v1/admin/finance/payments*.

import { Module } from '@nestjs/common';

import { AdminFinancePaymentsCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-controllers/admin-finance-payments-command.controller';
import { AdminFinancePaymentsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-controllers/admin-finance-payments-query.controller';
import { AdminFinancePaymentsReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-read.repository';
import { AdminFinancePaymentsQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments-query.service';
import { AdminFinancePaymentsRecordService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments-record.service';
import { AdminFinancePaymentsRefundService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments-refund.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [AdminFinancePaymentsQueryController, AdminFinancePaymentsCommandController],
  providers: [
    AdminFinancePaymentsReadRepository,
    AdminFinancePaymentsQueryService,
    AdminFinancePaymentsRecordService,
    AdminFinancePaymentsRefundService,
  ],
})
export class FinancePaymentsModule {}
