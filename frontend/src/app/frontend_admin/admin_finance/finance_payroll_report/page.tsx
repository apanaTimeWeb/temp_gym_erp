// RESPONSIBILITY: Thin Server Component route entry and localized SEO metadata for finance_payroll_report.
// DATA FLOW: Next.js route request -> localized metadata + AdminFinancePayrollReportMain client workspace.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinancePayrollReportMain from '@/app/frontend_admin/admin_finance/finance_payroll_report/components/main_view/AdminFinancePayrollReportMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_payroll_report');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

export default function AdminPayrollReportPage() {
  return <AdminFinancePayrollReportMain />;
}
