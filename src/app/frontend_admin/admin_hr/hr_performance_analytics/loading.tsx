// RESPONSIBILITY: Renders the skeleton loading state for the Staff Performance Dashboard.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_hr/hr_performance_analytics/loading.tsx)

import { getTranslations } from 'next-intl/server';

/**
 * Loading is the primary function implementation owned by this Admin module.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default async function Loading() {
  const t = await getTranslations('hr');
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="p-4 sm:p-6 space-y-6 w-full motion-safe:animate-pulse motion-safe:duration-base" data-testid="admin_hr-admin_hr-performance-loading-state">
      <span className="sr-only">{t('admin_hr_performance.loadingStatus')}</span>
      <div aria-hidden="true" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="h-8 w-48 bg-skeleton-base rounded-lg mb-2"></div>
          <div className="h-4 w-56 sm:w-64 bg-skeleton-base rounded-lg"></div>
        </div>
        <div className="h-11 w-full sm:w-64 bg-skeleton-base rounded-lg"></div>
      </div>
      <div aria-hidden="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={`hr-performance-skeleton-${i}`} className="h-24 bg-skeleton-base border border-border rounded-xl"></div>
        ))}
      </div>
      <div aria-hidden="true" className="h-64 bg-skeleton-base border border-border rounded-xl"></div>
    </div>
  );
}
