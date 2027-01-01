// RESPONSIBILITY: Provides the implementation for loading.tsx functionality within its module.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_finance/finance_summary/loading.tsx)

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_summary/components/AdminFinanceSummaryTableSkeleton';

/**
 * FinanceLoading renders accessible skeleton fallback while Finance Summary data loads.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default async function FinanceLoading() {
  const t = await getTranslations('admin_finance_summary');
  return (
    <div
      className="p-4 sm:p-6"
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin_finance-loading-state"
    >
      <span className="sr-only">{t('loadingPage')}</span>
      <div aria-hidden="true">
        <div className="h-10 w-48 bg-skeleton-base rounded-lg mb-6 motion-safe:animate-pulse motion-safe:duration-base"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={`finance-skeleton-${i}`} className="h-24 bg-skeleton-base rounded-xl border border-border motion-safe:animate-pulse motion-safe:duration-base"></div>
          ))}
        </div>
      </div>
      <AdminNavigationLayoutTableSkeleton cols={6} rows={6} />
    </div>
  );
}
