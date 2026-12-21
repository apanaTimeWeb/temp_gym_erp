"use client";
// RESPONSIBILITY: Main client shell for Subscription Invoices; isolates the invoices workflow inside a section Error Boundary and mounts the toast viewport.
// DATA FLOW: Route Server Component page.tsx -> AdminBillingSubscriptionInvoicesMain -> ConfirmProvider -> SectionErrorBoundary -> Invoices + ToastViewport.

import { useTranslations } from 'next-intl';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/feedback/AdminBillingSubscriptionInvoicesConfirmProvider';
import AdminSubscriptionsManagementInvoices from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/invoices/AdminBillingSubscriptionInvoicesInvoices';
import { AdminBillingSubscriptionInvoicesSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/shell/AdminBillingSubscriptionInvoicesSectionErrorBoundary';
import AdminBillingSubscriptionInvoicesToastViewport from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/feedback/AdminBillingSubscriptionInvoicesToastViewport';

export default function AdminBillingSubscriptionInvoicesMain() {
  const t = useTranslations();
  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <h1 className="text-2xl font-bold">{t('subscriptions.admin_subscriptions_main.auto_tabInvoices')}</h1>
      <section className="space-y-5" aria-label={t('subscriptions.admin_subscriptions_main.ariaInvoicesWorkflow')}>
        <AdminNavigationLayoutConfirmProvider>
          <AdminBillingSubscriptionInvoicesSectionErrorBoundary sectionName="invoices">
            <AdminSubscriptionsManagementInvoices />
          </AdminBillingSubscriptionInvoicesSectionErrorBoundary>
        </AdminNavigationLayoutConfirmProvider>
      </section>
      <AdminBillingSubscriptionInvoicesToastViewport />
    </main>
  );
}
