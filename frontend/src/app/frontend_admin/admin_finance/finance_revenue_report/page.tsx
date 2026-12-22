// RESPONSIBILITY: Thin Server Component route entry and localized SEO metadata for finance_revenue_report.
// DATA FLOW: Next.js route request -> localized metadata + AdminFinanceRevenueReportMain client workspace.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinanceRevenueReportMain from '@/app/frontend_admin/admin_finance/finance_revenue_report/components/main_view/AdminFinanceRevenueReportMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_revenue_report');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

export default function AdminRevenueReportPage() {
  return <AdminFinanceRevenueReportMain />;
}
