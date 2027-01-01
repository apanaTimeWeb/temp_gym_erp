// RESPONSIBILITY: Dedicated empty state for Cancellations Report with filter reset CTA.
'use client';

import { FileX, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Renders empty state when no cancellation records match active filters or period. */
export function SuperadminAnalyticsReportsCancellationsEmptyState({
  isFiltered = false,
  onClearFilters,
}: {
  isFiltered?: boolean;
  onClearFilters?: () => void;
}) {
  const t = useTranslations('superadmin_analytics_reports');
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center shadow-card"
      role="status"
      data-testid="analytics_reports_cancellations-empty-state"
    >
      <div className="w-16 h-16 rounded-full bg-floating border border-border flex items-center justify-center mb-4">
        <FileX size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-text-primary">{t('ui.no_report_data_title')}</h2>
      <p className="mt-2 text-sm text-text-secondary max-w-sm">{t('ui.no_report_data_description')}</p>
      {isFiltered && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="min-h-11 mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card hover:bg-surface-hover px-4 py-2 text-sm font-medium text-text-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.clear_all')}
        </button>
      )}
    </div>
  );
}
