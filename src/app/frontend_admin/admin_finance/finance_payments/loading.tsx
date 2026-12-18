// RESPONSIBILITY: Renders layout-matched skeleton placeholders for finance_payments during streaming/navigation.
// DATA FLOW: Next.js loading boundary → AdminFinancePaymentsTableSkeleton

import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentsTableSkeleton';

export default function FinanceLoading() {
  return (
    <div className="p-4 sm:p-6" data-testid="admin_finance-loading-state">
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
  );
}
