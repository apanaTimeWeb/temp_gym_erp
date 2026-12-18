"use client";
// RESPONSIBILITY: Handles and displays errors encountered while loading the Staff Performance Dashboard.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_hr/hr_performance_analytics/error.tsx)

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { logger } from '@/lib/logger';
import type { AdminHrPerformanceErrorProps } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/types/AdminHrPerformanceAnalyticsErrorPropsTypes';

/**
 * Error is the primary function implementation owned by this Admin module.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
export default function Error({
  error,
  reset,
}: AdminHrPerformanceErrorProps) {
  const t = useTranslations();

  // EFFECT: Logs sanitized error boundary events once without exposing internals in the UI.
  useEffect(() => {
    logger.error('HR performance error boundary caught an error', {
      errorName: error.name || 'Error',
      ...(error.digest ? { digest: error.digest } : {}),
    });
  }, [error]);

  return (
    <div className="p-4 sm:p-6 w-full mt-10">
      <div className="bg-danger-bg border border-border rounded-2xl p-8 text-center flex flex-col items-center">
        <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4" data-testid="admin_hr-error-status-1">
          <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-bold text-text-primary mb-2">{t('hr.Error.text_3f5701190c')}</h2>
        <p className="text-secondary text-sm mb-6 max-w-md">
          {t('hr.Error.text_f10af425f9')}</p>
        <button type="button"
          onClick={reset}
          className="flex items-center gap-2 px-5 py-2.5 bg-danger text-on-danger font-semibold rounded-xl hover:bg-danger-bg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95"
         data-testid="admin_hr-admin_hr-performance-error-state">
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          {t('hr.Error.text_cef2fe093b')}</button>
      </div>
    </div>
  );
}
