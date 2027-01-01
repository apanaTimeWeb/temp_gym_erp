// RESPONSIBILITY: Next.js loading.tsx � renders skeleton loader fallback while HR & Payroll module data loads.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_finance/finance_salary_advance_management/loading.tsx)

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/AdminFinanceSalaryAdvanceManagementTableSkeleton';

/**
 * FinanceSalaryAdvanceLoading renders accessible skeleton fallback while Salary Advance module data loads.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default async function FinanceSalaryAdvanceLoading() {
  const t = await getTranslations('admin_finance_salary_advance_management');
  return (
    <div
      className="p-4 sm:p-6"
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin_hr-loading-state"
    >
      <span className="sr-only">{t('loadingPage')}</span>
      <div aria-hidden="true">
        <div className="h-10 w-48 bg-skeleton-base rounded-lg mb-6 motion-safe:animate-pulse motion-safe:duration-base"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={`hr-skeleton-${i}`} className="h-24 bg-skeleton-base rounded-xl border border-border motion-safe:animate-pulse motion-safe:duration-base"></div>
          ))}
        </div>
      </div>
      <AdminNavigationLayoutTableSkeleton cols={9} rows={6} />
    </div>
  );
}
