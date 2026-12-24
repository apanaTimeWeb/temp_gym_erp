// RESPONSIBILITY: Registers query controller, service, and MASTER_DB read repository for billing-subscription-invoices (Rules 0A.2, 0E).
// FLOW: AdminBillingModule imports BillingSubscriptionInvoicesModule -> mounts GET /api/v1/admin/subscriptions/fetchInvoices.

import { Module } from '@nestjs/common';

import { AdminBillingSubscriptionInvoicesQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-controllers/admin-billing-subscription-invoices-query.controller';
import { AdminBillingSubscriptionInvoicesReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-repositories/admin-billing-subscription-invoices-read.repository';
import { AdminBillingSubscriptionInvoicesQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-services/admin-billing-subscription-invoices-query.service';

/** Autonomous read-only sub-module with zero sibling business module imports and zero root bootstrap calls. */
@Module({
  controllers: [AdminBillingSubscriptionInvoicesQueryController],
  providers: [
    AdminBillingSubscriptionInvoicesReadRepository,
    AdminBillingSubscriptionInvoicesQueryService,
  ],
})
export class BillingSubscriptionInvoicesModule {}
