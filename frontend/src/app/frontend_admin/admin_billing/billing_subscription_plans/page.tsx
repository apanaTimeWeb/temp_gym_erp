// RESPONSIBILITY: Thin Server Component route entry for Subscription Plans with localized metadata.
// DATA FLOW: Next.js route -> AdminBillingSubscriptionPlansMain client shell.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminBillingSubscriptionPlansMain from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/main_view/AdminBillingSubscriptionPlansMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('subscriptions.metadata');
  return {
    title: t('title'),
    description: t('description'),
  };
}

export default function AdminBillingSubscriptionPlansPage() {
  return <AdminBillingSubscriptionPlansMain />;
}
