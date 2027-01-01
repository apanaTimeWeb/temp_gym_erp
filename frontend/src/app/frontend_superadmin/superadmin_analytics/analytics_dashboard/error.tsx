// RESPONSIBILITY: Route-segment error fallback for analytics_dashboard exposing safe localized retry.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminAnalyticsDashboardNextErrorProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_next_error_props.types';

/**
 * @description Renders route-segment error recovery without exposing raw exception stacks or PII.
 * @dependencies Uses logger, next-intl, and semantic design tokens.
 * @edge-case Logs only non-PII failure metadata per error change.
 */
export default function SuperadminAnalyticsDashboardError({
  error,
  reset,
}: SuperadminAnalyticsDashboardNextErrorProps) {
  const t = useTranslations('superadmin_analytics');

  // EFFECT: Records non-PII route error metadata whenever error identity changes.
  useEffect(() => {
    logger.error('analytics_dashboard route error', { name: error.name, digest: error.digest });
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center min-h-96 p-6 sm:p-8 bg-card border border-danger-text rounded-2xl shadow-card text-center"
      data-testid="superadmin_analytics-error-superadmin-analytics-error-error"
    >
      <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h2 className="text-section-title font-bold text-text-primary mb-2">{t('ui.failed_to_load_view_e9d01d7')}</h2>
      <p className="text-text-secondary text-sm max-w-md mb-6">
        {t('ui.an_unexpected_error_occurred_while_rendering_thi_98c5e84')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-6 py-2.5 rounded-lg font-medium motion-safe:transition-colors motion-safe:duration-base shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
        data-testid="superadmin_analytics-error-analytics-error-try-again"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.try_again_cd71e9f')}
      </button>
    </div>
  );
}
