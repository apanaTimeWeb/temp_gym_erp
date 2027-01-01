import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinanceStaffDuesManagementMain from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/components/AdminFinanceStaffDuesManagementMain';

// Thin Server Component route entry for Admin Finance Staff Dues Management.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_staff_dues_management');
  return {
    title: t('pageTitle'),
    description: t('pageDescription'),
  };
}

export default function AdminFinanceStaffDuesManagementDuesPage() {
  return <AdminFinanceStaffDuesManagementMain />;
}
