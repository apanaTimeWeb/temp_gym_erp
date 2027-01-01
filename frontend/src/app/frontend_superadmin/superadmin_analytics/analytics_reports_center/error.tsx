// RESPONSIBILITY: Module-level Next.js error boundary for analytics_reports_center without leaking PII or stack traces.
'use client';
import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorBoundaryProps) {
  const t = useTranslations('superadmin_analytics_reports');

  // EFFECT INTENT: Logs non-PII boundary metadata once per error occurrence.
  useEffect(() => {
    logger.error('Reports Center error boundary triggered', { digest: error.digest, name: error.name });
  }, [error]);

  return (
    <div
      className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="superadmin_analytics_reports-error-reports-error-error"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-bg text-danger-text">
        <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <h1 className="mb-2 text-xl font-bold text-text-primary">{t('ui.failed_to_load_view_f0191174')}</h1>
      <p className="mb-6 max-w-md text-sm text-text-secondary">
        {t('ui.an_unexpected_error_occurred_while_rendering_1a97607b')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        data-testid="superadmin_analytics_reports-error-reports-error-try-again"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.try_again_d876a9fe')}
      </button>
    </div>
  );
}
