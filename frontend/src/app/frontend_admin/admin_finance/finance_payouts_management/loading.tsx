// RESPONSIBILITY: Renders layout-matched skeleton placeholders for finance_payouts_management during loading.
// DATA FLOW: Next.js loading boundary → skeleton layout

import { getTranslations } from 'next-intl/server';

export default async function PayoutsLoading() {
  const t = await getTranslations('admin_finance_payouts_management');
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="p-4 sm:p-6 space-y-6"
      data-testid="admin_payouts-loading-state"
    >
      <span className="sr-only">{t('loading.label')}</span>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {['row-1', 'row-2', 'row-3', 'row-4'].map((i) => (
          <div
            key={`payouts-skeleton-${i}`}
            className="h-28 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base"
          />
        ))}
      </div>
      <div className="h-10 w-full max-w-64 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
      <div className="h-80 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
    </div>
  );
}
