// RESPONSIBILITY: Renders the typed Manager grievance route error boundary, logs safe digest metadata, and exposes Retry.
'use client';
import { useEffect } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ManagerInfrastructureRouteErrorProps } from '@/app/frontend_manager/manager_infrastructure/types/ManagerInfrastructureRouteErrorTypes';

import { MANAGER_GRIEVANCE_RESOLUTION_ROUTES } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';

/** @description Route-level Error boundary for the Manager Grievance Resolution module. */
export default function Error({ error, reset }: ManagerInfrastructureRouteErrorProps) {
  const t = useTranslations('MANAGER_GRIEVANCE_RESOLUTION');

  // EFFECT: Records non-PII route error metadata once per distinct error instance.
  useEffect(() => {
    logger.error('Manager grievance route error', {
      route: MANAGER_GRIEVANCE_RESOLUTION_ROUTES.PAGES.HOME,
      module: 'manager/grievance_resolution',
      errorDigest: error.digest,
      timestamp: new Date().toISOString(),
    });
  }, [error]);

  return (
    <div role="alert" aria-live="assertive" data-testid="manager_grievance-error-status" className="m-4 sm:m-6 rounded-xl border border-danger bg-danger-bg p-6">
      <h2 className="text-base font-bold text-text-primary">{t('COPY_GRIEVANCES_COULD_NOT_BE_LOADED')}</h2>
      <p data-testid="manager_grievance-error-message" className="mt-1 text-sm text-text-secondary">{t('COPY_RETRY_MANAGER_GRIEVANCE_RESOLUTION_SCREEN')}</p>
      <button
        data-testid="manager_grievance-error-retry"
        type="button"
        onClick={reset}
        className="mt-4 min-h-11 min-w-11 rounded-lg bg-primary text-on-primary hover:bg-primary-hover px-4 font-semibold motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none cursor-pointer"
      >
        {t('COPY_TRY_AGAIN')}
      </button>
    </div>
  );
}
