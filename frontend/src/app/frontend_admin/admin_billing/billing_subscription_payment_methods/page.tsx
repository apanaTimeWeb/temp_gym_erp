// RESPONSIBILITY: Thin Server Component route entry for Subscription Payment Methods with localized metadata.
// DATA FLOW: Next.js route -> AdminBillingSubscriptionPaymentMethodsMain client shell.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminBillingSubscriptionPaymentMethodsMain from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/main_view/AdminBillingSubscriptionPaymentMethodsMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('subscriptions.metadata');
  return {
    title: t('title'),
    description: t('description'),
  };
}

export default function AdminSubscriptionsPaymentmethodsPage() {
  return <AdminBillingSubscriptionPaymentMethodsMain />;
}
