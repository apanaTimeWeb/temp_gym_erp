// RESPONSIBILITY: Renders CSV async export and printable PDF export action triggers for Reports Center.
'use client';
import { Download } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAnalyticsReportsExportButtonProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center_export_button.types';

export function SuperadminAnalyticsReportsCenterExportButton({
  onExportCSV,
  onExportPDF,
  isExporting = false,
}: SuperadminAnalyticsReportsExportButtonProps) {
  const t = useTranslations('superadmin_analytics_reports');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onExportCSV}
        disabled={isExporting}
        aria-busy={isExporting}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-input px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="superadmin_analytics_reports-superadmin-reports-export-button-reports-export-button-button"
      >
        <Download size={18} strokeWidth={2} aria-hidden="true" />
        {isExporting ? t('ui.exporting_6cf5a1d2') : t('ui.request_csv_export')}
      </button>
      <button
        type="button"
        onClick={onExportPDF}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="superadmin_analytics_reports-superadmin-reports-export-button-reports-export-button-pdf"
      >
        <Download size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.pdf_bcd1b686')}
      </button>
    </div>
  );
}
