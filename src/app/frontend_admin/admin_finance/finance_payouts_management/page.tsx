// RESPONSIBILITY: Thin Server Component route entry and localized SEO metadata for finance_payouts_management.
// DATA FLOW: Next.js route request -> localized metadata + AdminPayoutsMain client workspace.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminPayoutsMain from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/main_view/AdminFinancePayoutsManagementMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_payouts_management');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

export default function PayoutsPage() {
  return <AdminPayoutsMain />;
}
