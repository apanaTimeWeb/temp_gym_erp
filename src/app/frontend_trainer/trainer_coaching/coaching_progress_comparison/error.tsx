'use client';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('TRAINER_PROGRESS_TRACKING');

  useEffect(() => {
    logger.error('[coaching_progress_comparison] Route error', { digest: error.digest });
  }, [error]);

  return (
    <div role="alert" className="space-y-4 p-6 text-danger-text">
      <p>{t('TEXT_GENERIC_REQUEST_ERROR')}</p>
      <button
        type="button"
        className="min-h-11 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        onClick={reset}
      >
        {t('TEXT_RETRY')}
      </button>
    </div>
  );
}
