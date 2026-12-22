// RESPONSIBILITY: Renders the manager dashboard route-segment error fallback and exposes the documented retry action.
'use client';
import { useEffect } from 'react';

import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ManagerInfrastructureRouteErrorProps } from '@/app/frontend_manager/manager_infrastructure/types/ManagerInfrastructureRouteErrorTypes';

import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';


/** @description Route-level ManagerDashboardOverviewError for the Manager frontend module. */
export default function ManagerDashboardOverviewError({ error, reset }: ManagerInfrastructureRouteErrorProps) {
  const t = useTranslations('MANAGER_DASHBOARD');

// EFFECT: Effect lifecycle and dependency list are intentionally scoped to values that control this side effect.
  useEffect(() => {
    logger.error('Manager module route error', {
      route: MANAGER_DASHBOARD_OVERVIEW_ROUTES.PATHS.OVERVIEW,
      module: 'manager/dashboard',
      errorDigest: error.digest,
      timestamp: new Date().toISOString() });
  }, [error]);

  return (
    <div className="min-h-full flex items-center justify-center p-6 bg-page" data-testid="manager_manager_dashboard-dashboard-overview-error-boundary-fallback">
      <div role="alert" aria-live="assertive" className="bg-overlay border border-danger p-8 rounded-2xl shadow-dialog max-w-md w-full text-center space-y-4" data-testid="manager_dashboard-error-error">
        <div data-testid="manager_dashboard-error-status" className="w-14 h-14 bg-danger-bg rounded-full flex items-center justify-center mx-auto text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-xl font-bold text-text-primary">{t("COPY_DASHBOARD_UNAVAILABLE")}</h2>
        <p data-testid="manager_dashboard-error-message" className="text-sm text-text-secondary">{t("COPY_WE_COULDN_T_LOAD_DASHBOARD_MODULE_TRY_AGAIN")}</p>
        <button data-testid="manager_dashboard-error-retry"
          onClick={reset}
          className="min-h-11 min-w-32 px-6 py-2.5 bg-primary text-on-primary font-medium rounded-xl motion-safe:transition-[background-color,color,transform] hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
         type="button">{t("COPY_TRY_AGAIN")}</button>
      </div>
    </div>
  );
}
