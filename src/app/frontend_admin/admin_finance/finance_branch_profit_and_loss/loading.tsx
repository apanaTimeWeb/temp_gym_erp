// RESPONSIBILITY: Structural skeleton for the P&L page (Rule 9 — loading.tsx).
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_finance/finance_branch_profit_and_loss/loading.tsx)

import { getTranslations } from 'next-intl/server';

const KPI_SKELETON_KEYS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4', 'kpi-5', 'kpi-6'] as const;
const HEADER_SKELETON_KEYS = ['hdr-1', 'hdr-2', 'hdr-3', 'hdr-4', 'hdr-5', 'hdr-6', 'hdr-7', 'hdr-8'] as const;
const ROW_SKELETON_KEYS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const;
const CELL_SKELETON_KEYS = ['cell-1', 'cell-2', 'cell-3', 'cell-4', 'cell-5'] as const;

/**
 * AdminFinancePnlLoading renders the admin finance pnl loading UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default async function AdminFinancePnlLoading() {
  const t = await getTranslations('admin_finance_branch_profit_and_loss');
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="min-h-full pb-10 bg-page" data-testid="admin_finance-admin_finance-pnl-loading-state">
      <span className="sr-only">{t('loading.label')}</span>
      <div aria-hidden="true">
        {/* Header Skeleton */}
        <div className="bg-card border-b border-border px-6 py-4 flex items-center gap-4 sticky top-0 z-10">
          <div className="h-8 w-8 bg-skeleton-base rounded-lg motion-safe:animate-pulse motion-safe:duration-base" />
          <div className="min-w-0 space-y-1.5">
            <div className="h-5 w-full max-w-52 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
            <div className="h-3.5 w-full max-w-72 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Period Selector Skeleton */}
          <div className="flex flex-col sm:flex-row justify-between gap-3">
            <div className="h-10 w-full max-w-96 bg-skeleton-base rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
            <div className="h-10 w-28 bg-skeleton-base rounded-lg motion-safe:animate-pulse motion-safe:duration-base" />
          </div>

          {/* KPI Cards Skeleton — 6 cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
            {KPI_SKELETON_KEYS.map((key) => (
              <div key={key} className="bg-card border border-border rounded-xl p-4 space-y-2.5">
                <div className="w-9 h-9 bg-skeleton-base rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
                <div className="h-3 w-16 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
                <div className="h-6 w-24 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
                <div className="h-3 w-20 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
              </div>
            ))}
          </div>

          {/* Charts Skeleton */}
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
            <div className="xl:col-span-3 h-80 bg-skeleton-base border border-border rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
            <div className="xl:col-span-2 h-80 bg-skeleton-base border border-border rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
          </div>

          {/* Table Skeleton */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-surface-highlight border-b border-border px-4 py-3 flex gap-6">
              {HEADER_SKELETON_KEYS.map((key, i) => (
                <div key={key} className={`h-3.5 rounded motion-safe:animate-pulse motion-safe:duration-base ${i === 0 ? 'w-32' : 'w-20'} bg-skeleton-base`} />
              ))}
            </div>
            {ROW_SKELETON_KEYS.map((rowKey) => (
              <div key={rowKey} className="px-4 py-3.5 border-b border-border flex items-center gap-6">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-skeleton-base motion-safe:animate-pulse shrink-0 motion-safe:duration-base" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-28 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
                    <div className="h-3 w-20 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
                  </div>
                </div>
                {CELL_SKELETON_KEYS.map((cellKey) => (
                  <div key={`${rowKey}-${cellKey}`} className="h-3.5 w-16 bg-skeleton-base rounded motion-safe:animate-pulse motion-safe:duration-base" />
                ))}
                <div className="h-6 w-20 bg-skeleton-base rounded-full motion-safe:animate-pulse motion-safe:duration-base" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
