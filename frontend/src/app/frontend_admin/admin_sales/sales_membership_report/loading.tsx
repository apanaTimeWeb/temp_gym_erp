// RESPONSIBILITY: Renders an accessible async Server Component skeleton while sales_membership_report loads.
// DATA FLOW: Next.js route suspense boundary → semantic loading skeleton with live announcement.
import { getTranslations } from 'next-intl/server';

const SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6', 'row-7', 'row-8'] as const;
const SKELETON_COLS = ['col-1', 'col-2', 'col-3', 'col-4', 'col-5'] as const;

export default async function Loading() {
  const t = await getTranslations('sales');
  return (
    <div
      className="min-h-screen flex flex-col p-4 sm:p-6 space-y-5 bg-page"
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin_sales-loading-state"
    >
      <span className="sr-only">{t('admin_sales_membership_report.text_a873abb3d3')}</span>
      <div aria-hidden="true" className="space-y-5">
        <div className="h-11 bg-skeleton-base motion-safe:animate-pulse rounded-md w-1/4 motion-safe:duration-base" />
        <div className="w-full bg-card border border-border rounded-lg overflow-hidden">
          <div className="w-full h-12 bg-surface-highlight border-b border-border" />
          <div className="flex flex-col">
            {SKELETON_ROWS.map((rowKey) => (
              <div
                key={rowKey}
                className="flex items-center gap-4 px-6 h-11 border-b border-border motion-safe:animate-pulse motion-safe:duration-base"
              >
                {SKELETON_COLS.map((colKey) => (
                  <div key={`${rowKey}-${colKey}`} className="h-4 bg-skeleton-base rounded flex-1" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
