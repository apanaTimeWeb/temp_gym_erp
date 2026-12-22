// RESPONSIBILITY: Accessible async skeleton loading UI for the Membership Growth Report page.
// DATA FLOW: Next.js route loading boundary → layout-matching skeleton blocks.

import { getTranslations } from 'next-intl/server';

/**
 * ReportsLoading renders the accessible skeleton UI while the membership growth report route streams.
 */
export default async function ReportsLoading() {
  const t = await getTranslations('sales_membership_growth_report');
  return (
    <div className="p-4 sm:p-6 space-y-6" role="status" aria-busy="true" aria-live="polite" data-testid="admin_sales-loading-state">
      <span className="sr-only">{t('loading_page')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-11 w-48 bg-skeleton-base rounded-lg motion-safe:animate-pulse border border-border motion-safe:duration-base" />
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {['row-1', 'row-2', 'row-3', 'row-4'].map((i) => <div key={`reports-skeleton-${i}`} className="h-28 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />)}
        </div>
        <div className="h-12 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
        <div className="h-80 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
      </div>
    </div>
  );
}
