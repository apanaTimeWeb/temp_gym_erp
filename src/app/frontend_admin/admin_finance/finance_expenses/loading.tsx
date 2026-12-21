// RESPONSIBILITY: Renders layout-matched skeleton placeholders for finance_expenses during streaming/navigation.
// DATA FLOW: Next.js loading boundary → AdminFinanceExpensesTableSkeleton

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_expenses/components/AdminFinanceExpensesTableSkeleton';

export default async function FinanceLoading() {
  const t = await getTranslations('admin_finance_expenses');
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="p-4 sm:p-6" data-testid="admin_finance-loading-state">
      <span className="sr-only">{t('loading.label')}</span>
      <div aria-hidden="true">
        <div className="h-10 w-full max-w-48 bg-skeleton-base rounded-lg mb-6 motion-safe:animate-pulse motion-safe:duration-base" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={`finance-skeleton-${i}`}
              className="h-24 bg-skeleton-base rounded-xl border border-border motion-safe:animate-pulse motion-safe:duration-base"
            />
          ))}
        </div>
        <AdminNavigationLayoutTableSkeleton cols={6} rows={6} />
      </div>
    </div>
  );
}
