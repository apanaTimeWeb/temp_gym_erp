// RESPONSIBILITY: Error boundary for Manager Support Tickets route.
'use client';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';

export default function ManagerSupportTicketsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  return (
    <div className="p-8 text-center space-y-4 max-w-md mx-auto my-12" role="alert" aria-live="assertive">
      <div className="w-12 h-12 rounded-full bg-danger-bg text-danger-text flex items-center justify-center mx-auto">
        <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-text-primary">{t('ERROR_LOAD_TITLE')}</h2>
      <p className="text-xs text-text-secondary">{ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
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
