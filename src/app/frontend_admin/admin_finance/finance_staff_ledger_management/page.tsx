import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinanceStaffLedgerManagementMain from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/components/AdminFinanceStaffLedgerManagementMain';

// Thin Server Component route entry for Admin Finance Staff Ledger Management.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_staff_ledger_management');
  return {
    title: t('pageTitle'),
    description: t('pageDescription'),
  };
}

export default function AdminFinanceStaffLedgerManagementLedgerPage() {
  return <AdminFinanceStaffLedgerManagementMain />;
}
