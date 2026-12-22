import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinanceSalaryAdvanceManagementMain from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/AdminFinanceSalaryAdvanceManagementMain';

// Thin Server Component route entry for Admin Finance Salary Advance Management.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_salary_advance_management');
  return {
    title: t('pageTitle'),
    description: t('pageDescription'),
  };
}

export default function AdminFinanceSalaryAdvanceManagementAdvancePage() {
  return <AdminFinanceSalaryAdvanceManagementMain />;
}
