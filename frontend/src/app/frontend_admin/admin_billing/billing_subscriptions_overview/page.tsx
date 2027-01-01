// RESPONSIBILITY: Thin Server Component route entry for Subscriptions Overview with localized metadata.
// DATA FLOW: Next.js route -> AdminBillingSubscriptionsOverviewMain client shell.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminBillingSubscriptionsOverviewMain from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/main_view/AdminBillingSubscriptionsOverviewMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('subscriptions.metadata');
  return {
    title: t('title'),
    description: t('description'),
  };
}

export default function AdminBillingSubscriptionsOverviewPage() {
  return <AdminBillingSubscriptionsOverviewMain />;
}
