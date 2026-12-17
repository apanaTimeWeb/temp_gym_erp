// RESPONSIBILITY: Renders analytics data-fetch failure alert with recoverable Retry action.
'use client';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAnalyticsMainErrorStateProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_main_error_state.types';

/**
 * @description Renders recoverable analytics query error banner using secondary heading level inside Main.
 * @dependencies Consumes localized/domain error message and retry handler via props.
 * @edge-case Avoids duplicating H1 alongside PageHeader and preserves accessible focus ring.
 */
export function SuperadminAnalyticsDashboardMainErrorState({
  message,
  onRetry,
}: SuperadminAnalyticsMainErrorStateProps) {
  const t = useTranslations('superadmin_analytics');
  return (
    <section
      className="flex flex-col items-center space-y-4 rounded-2xl border border-danger-text bg-danger-bg p-6 text-center shadow-card"
      role="alert"
      data-testid="superadmin_analytics-superadmin-analytics-main-error-state-superadmin_analytics-main-error-state"
    >
      <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      <h2
        className="text-section-title font-semibold text-danger-text"
        data-testid="superadmin_analytics-superadmin-analytics-main-error-state-main-error-state-error"
      >
        {t('ui.unable_to_load_analytics')}
      </h2>
      <p className="text-sm text-text-secondary max-w-md" data-testid="superadmin_analytics-analyticsmainerrorstate-state">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 min-w-32 inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-medium text-on-primary motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        data-testid="superadmin_analytics-superadmin-analytics-main-error-state-superadmin_analytics-main-error-retry"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.try_again_cd71e9f')}
      </button>
    </section>
  );
}
