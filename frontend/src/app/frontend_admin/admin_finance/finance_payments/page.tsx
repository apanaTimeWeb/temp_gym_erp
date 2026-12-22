// RESPONSIBILITY: Server route entry and SEO metadata for the independently navigable Finance Payments capability.
// DATA FLOW: Next.js route request -> localized metadata + AdminFinancePaymentsMain client workspace.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinancePaymentsMain from '@/app/frontend_admin/admin_finance/finance_payments/components/main_view/AdminFinancePaymentsMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_payments');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

export default function AdminFinancePaymentsPage() {
  return <AdminFinancePaymentsMain />;
}
