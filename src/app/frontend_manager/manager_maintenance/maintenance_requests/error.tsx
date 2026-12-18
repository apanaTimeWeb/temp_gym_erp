// RESPONSIBILITY: Renders the typed Manager maintenance route error boundary and its retry action.
'use client';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import { MANAGER_MAINTENANCE_REQUESTS_ROUTES } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';
import type { ManagerInfrastructureRouteErrorProps } from '@/app/frontend_manager/manager_infrastructure/types/ManagerInfrastructureRouteErrorTypes';

/** @description Route-level Error for the Manager frontend module. */
export default function Error({ error, reset }: ManagerInfrastructureRouteErrorProps) {
  const t = useTranslations('MANAGER_MAINTENANCE_REQUESTS');

  // EFFECT: Records route error digest telemetry without exposing PII.
  useEffect(() => {
    logger.error('Manager module route error', {
      route: MANAGER_MAINTENANCE_REQUESTS_ROUTES.PAGES.HOME,
      module: 'manager/maintenance',
      errorDigest: error.digest,
      timestamp: new Date().toISOString(),
    });
  }, [error]);

  return (
    <div role="alert" aria-live="assertive" data-testid="manager_maintenance-error-status" className="m-4 sm:m-6 rounded-xl border border-danger bg-danger-bg p-6">
      <h2 className="text-base font-bold text-text-primary">{t("COPY_MAINTENANCE_COULD_NOT_BE_LOADED")}</h2>
      <p data-testid="manager_maintenance-error-message" className="mt-1 text-sm text-text-secondary">{t("COPY_RETRY_MANAGER_MAINTENANCE_REQUESTS_SCREEN")}</p>
      <button data-testid="manager_maintenance-error-retry" type="button" onClick={reset} className="mt-4 min-h-11 min-w-11 rounded-lg bg-primary text-on-primary px-4 font-semibold motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:bg-primary-hover cursor-pointer">{t("COPY_TRY_AGAIN")}</button>
    </div>
  );
}
