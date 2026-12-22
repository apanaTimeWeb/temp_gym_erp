"use client";
// RESPONSIBILITY: Displays the active report section's independent loading/error/retry state.
// DATA FLOW: section status → AdminAttendanceReportsSectionState → accessible status or Retry action.

import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { AdminAttendanceReportsSectionStateProps } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsSectionStatePropsTypes';

/** @description Renders section-scoped loading skeleton banner or non-technical Retry error recovery block. */
export default function AdminAttendanceReportsSectionState({ status, errorMessage, onRetry }: AdminAttendanceReportsSectionStateProps) {
  const t = useTranslations();
  if (status === 'success') return null;
  if (status === 'pending') {
    return (
      <div
        className="rounded-xl border border-border bg-card p-8 text-center text-sm text-secondary min-h-48 flex items-center justify-center"
        role="status"
        aria-live="polite"
        data-testid="reports-analytics-reports-analytics-section-state-status-region"
      >
        {t('reports.admin_reports_main.loadingSection')}
      </div>
    );
  }
  return (
    <section className="space-y-3 rounded-xl border border-danger bg-danger-bg p-4" role="alert">
      <p className="text-sm text-danger-text">{errorMessage || t('reports.admin_reports_main.loadError')}</p>
      <button
        type="button"
        onClick={() => void onRetry()}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border-input bg-card px-3 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        data-testid="reports-analytics-reports-analytics-section-state-on-retry"
      >
        <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('reports.admin_reports_main.retry')}</span>
      </button>
    </section>
  );
}
