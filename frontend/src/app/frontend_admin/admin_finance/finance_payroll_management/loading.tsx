// RESPONSIBILITY: Renders layout-matched skeleton placeholders for finance_payroll_management during streaming/loading.
// DATA FLOW: Next.js loading boundary → AdminFinancePayrollManagementTableSkeleton

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/AdminFinancePayrollManagementTableSkeleton';

export default async function FinancePayrollLoading() {
  const t = await getTranslations('admin_finance_payroll_management');
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="p-4 sm:p-6"
      data-testid="admin_hr-loading-state"
    >
      <span className="sr-only">{t('loading.label')}</span>
      <div className="h-10 w-full max-w-48 bg-skeleton-base rounded-lg mb-6 motion-safe:animate-pulse motion-safe:duration-base" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={`hr-skeleton-${i}`}
            className="h-24 bg-skeleton-base rounded-xl border border-border motion-safe:animate-pulse motion-safe:duration-base"
          />
        ))}
      </div>
      <AdminNavigationLayoutTableSkeleton cols={9} rows={6} />
    </div>
  );
}
