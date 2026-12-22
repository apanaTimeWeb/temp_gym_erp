'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';

export interface ManagerChurnRecoveryErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ManagerChurnRecoveryError({ error, reset }: ManagerChurnRecoveryErrorProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  // EFFECT: Report route-level error digest via central logger without exposing raw message/stack or PII.
  useEffect(() => {
    logger.error('Churn recovery route error boundary triggered', {
      digest: error.digest ?? null,
      errorName: error.name,
    });
  }, [error]);

  return (
    <section
      className="flex min-h-full items-center justify-center p-6 bg-page text-text-primary"
      role="alert"
      data-testid="manager_manager_communications-communications-churn-recovery-error-boundary-fallback"
    >
      <div className="max-w-md w-full rounded-2xl border border-danger bg-card p-6 text-center space-y-4 shadow-card">
        <AlertTriangle size={20} strokeWidth={2} className="mx-auto text-danger-text" aria-hidden="true" />
        <p className="text-sm font-semibold text-text-primary">{t('TEXT_GENERIC_ERROR')}</p>
        <button
          type="button"
          onClick={reset}
          data-testid="manager_manager_communications-communications-churn-recovery-error-boundary-button-retry"
          className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('COPY_TRY_AGAIN')}
        </button>
      </div>
    </section>
  );
}
