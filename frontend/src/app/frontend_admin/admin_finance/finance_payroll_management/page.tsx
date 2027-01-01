// RESPONSIBILITY: Thin Server Component route entry and localized SEO metadata for finance_payroll_management.
// DATA FLOW: Next.js route request -> localized metadata + AdminFinancePayrollManagementMain client workspace.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinancePayrollManagementMain from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/main_view/AdminFinancePayrollManagementMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_payroll_management');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

export default function AdminFinancePayrollManagementPayrollPage() {
  return <AdminFinancePayrollManagementMain />;
}
