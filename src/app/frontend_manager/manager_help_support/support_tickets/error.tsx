// RESPONSIBILITY: Error boundary for Manager Support Tickets route with non-PII structured logging and Retry recovery.
'use client';
import { useEffect } from 'react';

import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import { MANAGER_SUPPORT_TICKETS_ROUTES } from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';
import { getManagerSupportTicketsErrorMessage } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsDomainError';

export default function ManagerSupportTicketsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');

  // EFFECT: Records non-PII route error metadata once per distinct error instance.
  useEffect(() => {
    logger.error('Manager support tickets route error', {
      route: MANAGER_SUPPORT_TICKETS_ROUTES.PATHS.LEAF,
      module: 'manager/support_tickets',
      errorDigest: error.digest,
      timestamp: new Date().toISOString(),
    });
  }, [error]);

  return (
    <div className="p-8 text-center space-y-4 max-w-md mx-auto my-12" role="alert" aria-live="assertive">
      <div className="w-12 h-12 rounded-full bg-danger-bg text-danger-text flex items-center justify-center mx-auto">
        <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-text-primary">{t('ERROR_LOAD_TITLE')}</h2>
      <p className="text-xs text-text-secondary">{getManagerSupportTicketsErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 min-w-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
      >
        <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ERROR_LOAD_RETRY')}
      </button>
    </div>
  );
}
