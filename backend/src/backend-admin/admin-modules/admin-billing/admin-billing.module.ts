// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-billing sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminBillingModule -> Plans, Coupons, PaymentMethods, SubscriptionInvoices.

import { Module } from '@nestjs/common';

import { BillingCouponsManagementModule } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/billing-coupons-management.module';
import { BillingPlansCatalogModule } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/billing-plans-catalog.module';
import { BillingSubscriptionInvoicesModule } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/billing-subscription-invoices.module';
import { BillingSubscriptionPaymentMethodsModule } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/billing-subscription-payment-methods.module';
import { BillingSubscriptionPlansModule } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/billing-subscription-plans.module';
import { BillingSubscriptionsOverviewModule } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/billing-subscriptions-overview.module';
import { BillingUsageAnalyticsModule } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/billing-usage-analytics.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [
    BillingPlansCatalogModule,
    BillingCouponsManagementModule,
    BillingSubscriptionInvoicesModule,
    BillingSubscriptionPaymentMethodsModule,
    BillingSubscriptionPlansModule,
    BillingSubscriptionsOverviewModule,
    BillingUsageAnalyticsModule,
  ],
  exports: [
    BillingPlansCatalogModule,
    BillingCouponsManagementModule,
    BillingSubscriptionInvoicesModule,
    BillingSubscriptionPaymentMethodsModule,
    BillingSubscriptionPlansModule,
    BillingSubscriptionsOverviewModule,
    BillingUsageAnalyticsModule,
  ],
})
export class AdminBillingModule {}
