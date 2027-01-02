// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-billing/billing-invoices-management (Rule 0A.2).
// FLOW: SuperadminBillingModule imports BillingInvoicesManagementModule (zero exports).

import { Module } from '@nestjs/common';

import { SuperadminBillingInvoicesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-controllers/superadmin-billing-invoices-command.controller';
import { SuperadminBillingInvoicesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-controllers/superadmin-billing-invoices-query.controller';
import { SuperadminBillingInvoicesReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-read.repository';
import { SuperadminBillingInvoicesRecoveryReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-recovery-read.repository';
import { SuperadminBillingInvoicesWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-write.repository';
import { SuperadminBillingInvoicesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-invoices-orchestrator.service';
import { SuperadminBillingInvoicesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-invoices-query.service';
import { SuperadminBillingRenewalService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-renewal.service';

/** Autonomous sub-module owning /superadmin/saas-billing/invoices routes, subscriptions, and invoice ledger. */
@Module({
  controllers: [
    SuperadminBillingInvoicesQueryController,
    SuperadminBillingInvoicesCommandController,
  ],
  providers: [
    SuperadminBillingInvoicesReadRepository,
    SuperadminBillingInvoicesRecoveryReadRepository,
    SuperadminBillingInvoicesWriteRepository,
    SuperadminBillingInvoicesQueryService,
    SuperadminBillingInvoicesOrchestratorService,
    SuperadminBillingRenewalService,
  ],
})
export class BillingInvoicesManagementModule {}
