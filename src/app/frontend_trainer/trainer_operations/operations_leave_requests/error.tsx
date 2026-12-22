"use client";
// RESPONSIBILITY: Route-level error boundary logging failures via @/lib/logger and offering a Retry action.
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';

export default function OperationsLeaveRequestsError({ error, reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('TRAINER_SCHEDULE');

  useEffect(() => {
    if (typeof logger?.error === 'function') {
      logger.error('Trainer operations leave requests route error', error);
    }
  }, [error]);

  return (
    <div role="alert" className="rounded-xl bg-danger-bg border border-danger p-6 text-danger-text space-y-3">
      <p className="text-sm font-medium">{t('TEXT_UNABLE_TO_LOAD_LEAVE_REQUESTS')}</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 rounded-lg bg-primary px-5 text-on-primary text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {t('TEXT_RETRY')}
      </button>
    </div>
  );
}
