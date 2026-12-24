// RESPONSIBILITY: Registers controllers, services, and repositories for billing-subscription-payment-methods (Rules 0A.2, 0E).
// FLOW: AdminBillingModule imports BillingSubscriptionPaymentMethodsModule -> mounts 3 tokenized payment-method endpoints.

import { Module } from '@nestjs/common';

import { AdminBillingSubscriptionPaymentMethodsCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-controllers/admin-billing-subscription-payment-methods-command.controller';
import { AdminBillingSubscriptionPaymentMethodsQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-controllers/admin-billing-subscription-payment-methods-query.controller';
import { AdminBillingSubscriptionPaymentMethodsReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/admin-billing-subscription-payment-methods-read.repository';
import { AdminBillingSubscriptionPaymentMethodsWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/admin-billing-subscription-payment-methods-write.repository';
import { AdminBillingSubscriptionPaymentMethodsOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-services/admin-billing-subscription-payment-methods-orchestrator.service';
import { AdminBillingSubscriptionPaymentMethodsQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-services/admin-billing-subscription-payment-methods-query.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    AdminBillingSubscriptionPaymentMethodsQueryController,
    AdminBillingSubscriptionPaymentMethodsCommandController,
  ],
  providers: [
    AdminBillingSubscriptionPaymentMethodsReadRepository,
    AdminBillingSubscriptionPaymentMethodsWriteRepository,
    AdminBillingSubscriptionPaymentMethodsQueryService,
    AdminBillingSubscriptionPaymentMethodsOrchestratorService,
  ],
})
export class BillingSubscriptionPaymentMethodsModule {}
