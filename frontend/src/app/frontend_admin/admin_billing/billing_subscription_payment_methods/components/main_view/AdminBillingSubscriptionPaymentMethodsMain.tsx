"use client";
// RESPONSIBILITY: Main client shell for Payment Methods; mounts standalone ConfirmProvider, SectionErrorBoundary, and ToastViewport.
// DATA FLOW: Route Server Component page.tsx -> Main -> ConfirmProvider -> SectionErrorBoundary -> PaymentMethod + ToastViewport.

import { useTranslations } from 'next-intl';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/feedback/AdminBillingSubscriptionPaymentMethodsConfirmProvider';
import AdminSubscriptionsManagementPaymentMethod from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/payment_method/AdminBillingSubscriptionPaymentMethodsPaymentMethod';
import { AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/shell/AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary';
import AdminBillingSubscriptionPaymentMethodsToastViewport from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/feedback/AdminBillingSubscriptionPaymentMethodsToastViewport';

export default function AdminBillingSubscriptionPaymentMethodsMain() {
  const t = useTranslations();
  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <h1 className="text-2xl font-bold">{t('subscriptions.admin_subscriptions_main.auto_tabPayment')}</h1>
      <section className="space-y-5" aria-label={t('subscriptions.admin_subscriptions_main.ariaPaymentMethodsWorkflow')}>
        <AdminNavigationLayoutConfirmProvider>
          <AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary sectionName="payment-methods">
            <AdminSubscriptionsManagementPaymentMethod />
          </AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary>
        </AdminNavigationLayoutConfirmProvider>
      </section>
      <AdminBillingSubscriptionPaymentMethodsToastViewport />
    </main>
  );
}
