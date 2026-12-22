'use client';
// RESPONSIBILITY: Route-level error fallback for communications_automations with safe structured logging and retry action.
import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES } from '@/app/frontend_manager/manager_communications/communications_automations/config/manager_communications_communications_automations.url_config';

export default function ManagerWorkflowError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  // EFFECT: Log route-segment error digest without exposing raw stack or PII to users.
  useEffect(() => {
    logger.error('Manager communications automations route error', {
      route: MANAGER_COMMUNICATIONS_CAMPAIGNS_ROUTES.UI.HOME,
      module: 'manager/communications/automations',
      errorDigest: error.digest,
      timestamp: new Date().toISOString(),
    });
  }, [error]);

  return (
    <section
      className="min-h-full flex items-center justify-center p-6 bg-page"
      role="alert"
      data-testid="manager_manager_communications-communications-automations-error-boundary-fallback"
    >
      <div className="bg-overlay border border-danger p-8 rounded-2xl shadow-dialog max-w-md w-full text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-danger-bg text-danger-text flex items-center justify-center mx-auto" aria-hidden="true">
          <AlertTriangle size={18} strokeWidth={2} />
        </div>
        <h2 className="text-lg font-bold text-text-primary">{t('COPY_COMMUNICATIONS_UNAVAILABLE')}</h2>
        <p className="text-sm text-text-secondary">{t('COPY_WE_COULDN_T_LOAD_COMMUNICATIONS_MODULE_TRY_AGAIN')}</p>
        <button
          type="button"
          onClick={reset}
          data-testid="manager_manager_communications-communications-automations-error-boundary-button-retry"
          className="min-h-11 min-w-32 px-5 py-2.5 bg-primary text-on-primary font-semibold rounded-xl hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_TRY_AGAIN')}
        </button>
      </div>
    </section>
  );
}
