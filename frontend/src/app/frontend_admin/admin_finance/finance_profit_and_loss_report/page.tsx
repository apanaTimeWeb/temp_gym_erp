// RESPONSIBILITY: Thin Server Component route entry and localized SEO metadata for finance_profit_and_loss_report.
// DATA FLOW: Next.js route request -> localized metadata + AdminFinanceProfitAndLossReportMain client workspace.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinanceProfitAndLossReportMain from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/main_view/AdminFinanceProfitAndLossReportMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_profit_and_loss_report');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

export default function AdminPAndLReportPage() {
  return <AdminFinanceProfitAndLossReportMain />;
}
