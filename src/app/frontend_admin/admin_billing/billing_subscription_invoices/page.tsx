// RESPONSIBILITY: Thin Server Component route entry for Subscription Invoices with localized metadata.
// DATA FLOW: Next.js route -> AdminBillingSubscriptionInvoicesMain client shell.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminBillingSubscriptionInvoicesMain from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/main_view/AdminBillingSubscriptionInvoicesMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('subscriptions.metadata');
  return {
    title: t('title'),
    description: t('description'),
  };
}

export default function AdminBillingSubscriptionInvoicesPage() {
  return <AdminBillingSubscriptionInvoicesMain />;
}
