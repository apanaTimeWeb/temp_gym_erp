// RESPONSIBILITY: Renders accessible Tenant Health section error banner with layered 4xx/5xx message and Retry button.
'use client';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { resolveSuperadminAnalyticsReportsHealthFeedback } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFeedback';

interface SuperadminAnalyticsReportsHealthSectionErrorProps {
  error?: unknown;
  onRetry: () => void;
}

export default function SuperadminAnalyticsReportsHealthSectionError({
  error,
  onRetry,
}: SuperadminAnalyticsReportsHealthSectionErrorProps) {
  const t = useTranslations('superadmin_analytics_reports');
  const message = resolveSuperadminAnalyticsReportsHealthFeedback(
    error,
    t('ui.reports_could_not_be_loaded_56a2a15d'),
  );

  return (
    <div
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-danger-bg p-6 text-center shadow-card"
      role="alert"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-danger-text">
        <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="font-medium text-danger-text">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.retry_6327b4e5')}
      </button>
    </div>
  );
}
