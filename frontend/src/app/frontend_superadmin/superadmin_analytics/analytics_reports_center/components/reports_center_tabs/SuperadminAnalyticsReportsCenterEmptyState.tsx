// RESPONSIBILITY: Renders accessible empty state when no revenue report rows match active filters.
'use client';
import { FileBarChart2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function SuperadminAnalyticsReportsCenterEmptyState() {
  const t = useTranslations('superadmin_analytics_reports');

  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center shadow-card"
      role="status"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
        <FileBarChart2 size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-text-primary">{t('ui.no_report_data_title')}</h2>
      <p className="mt-1.5 max-w-md text-sm text-text-secondary">{t('ui.no_report_data_description')}</p>
    </div>
  );
}
