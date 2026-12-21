// RESPONSIBILITY: Thin Server Component route entry for Finance Expenses; delegates interactive UI to AdminFinanceExpensesMain.
// DATA FLOW: Next.js route -> AdminFinanceExpensesPage -> AdminFinanceExpensesMain (admin_finance/finance_expenses/page.tsx)

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminFinanceExpensesMain from '@/app/frontend_admin/admin_finance/finance_expenses/components/main_view/AdminFinanceExpensesMain';

/** Generates localized route metadata from the owning finance_expenses locale bundle. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_finance_expenses');
  return {
    title: t('metadata.title'),
    description: t('metadata.description'),
  };
}

/** Route entry for the independently navigable Finance Expenses capability. */
export default function AdminFinanceExpensesPage() {
  return <AdminFinanceExpensesMain />;
}
