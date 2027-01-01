'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

interface NotificationsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function NotificationsError({ error, reset }: NotificationsErrorProps) {
  const t = useTranslations('superadmin_communication_notifications');

  // EFFECT: log sanitized route error metadata without leaking PII or stack internals
  useEffect(() => {
    logger.error('Notifications route error', { name: error.name, digest: error.digest });
  }, [error]);

  return (
    <section
      role="alert"
      className="flex min-h-96 flex-col items-center justify-center rounded-xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      data-testid="communication_notifications-route-error"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-bg">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h1 className="mb-2 text-xl font-bold text-text-primary">{t('ui.notifications_could_not_be_loaded')}</h1>
      <p className="mb-6 max-w-md text-sm text-text-secondary">
        {t('ui.an_unexpected_error_occurred_while_rendering_thi_179039d')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
        data-testid="communication_notifications-error-retry"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('ui.retry_88c6aec')}</span>
      </button>
    </section>
  );
}
