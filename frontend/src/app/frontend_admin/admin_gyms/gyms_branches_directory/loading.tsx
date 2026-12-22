// RESPONSIBILITY: Renders the skeleton loading fallback for the branches module.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_branches/branches_directory/loading.tsx)

import { getTranslations } from 'next-intl/server';

/**
 * BranchesLoading renders accessible skeleton loading fallback for the branches directory module.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default async function BranchesLoading() {
  const t = await getTranslations('admin_gyms_branches_directory');
  return (
    <div
      className="min-h-full p-4 sm:p-6 space-y-6 bg-page"
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin_branches-loading-state"
    >
      <span className="sr-only">{t('loadingPage')}</span>
      <div aria-hidden="true" className="space-y-6">
        {/* Header skeleton */}
        <div className="h-16 bg-skeleton-base rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {["row-1", "row-2", "row-3", "row-4"].map(i => (
            <div key={`branches-skeleton-${i}`} className="h-64 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
          ))}
        </div>
      </div>
    </div>
  );
}
