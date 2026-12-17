// RESPONSIBILITY: Route-segment error fallback exposing safe localized retry without internal error details.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

/**
 * @description Renders recoverable route error UI without leaking raw exception strings or stacks.
 * @dependencies Uses logger and semantic design tokens.
 * @edge-case Logs only non-PII failure metadata once per error instance.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('superadmin_affiliates');

  // EFFECT: Records non-PII error metadata when route error changes.
  useEffect(() => {
    logger.error('affiliates_payout_history route error', { name: error.name, digest: error.digest });
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center min-h-80 rounded-2xl border border-danger-text bg-danger-bg p-6 sm:p-8 text-center shadow-card"
      data-testid="affiliates_payout_history-route-error"
    >
      <div className="w-16 h-16 bg-card border border-danger-text rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h2 className="text-section-title font-bold text-text-primary mb-2">{t('ui.failed_to_load_view_34be2c7')}</h2>
      <p className="text-sm text-text-secondary max-w-md mb-6">{t('ui.unable_to_load_payout_history_113f9d3')}</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover px-5 py-2.5 text-sm font-medium text-on-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('actions.retry')}
      </button>
    </div>
  );
}
