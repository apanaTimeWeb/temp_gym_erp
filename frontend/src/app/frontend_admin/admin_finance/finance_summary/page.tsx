import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinanceSummaryMain from '@/app/frontend_admin/admin_finance/finance_summary/components/AdminFinanceSummaryMain';

// Thin Server Component route entry for Admin Finance Summary.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_summary');
  return {
    title: t('pageTitle'),
    description: t('pageDescription'),
  };
}

export default function AdminFinanceSummaryPage() {
  return <AdminFinanceSummaryMain />;
}
