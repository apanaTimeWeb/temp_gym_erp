// RESPONSIBILITY: Renders/orchestrates error within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the superadmin_platform_configuration_features route-segment error fallback and provides the documented recovery path.
import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminPlatformConfigurationFeaturesManagementNextErrorProps } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_next_error_props.types';



/**
 * @description Renders the route-segment error boundary for the owning Superadmin route and exposes a recoverable retry action.
 * @dependencies Uses the existing module logger and approved semantic design tokens; no feature business data is owned here.
 * @edge-case Avoids exposing raw error internals while keeping retry and recovery available after render failures.
 */
export default function ErrorBoundary({ error, reset }: SuperadminPlatformConfigurationFeaturesManagementNextErrorProps) {
  const t = useTranslations('superadmin_platform_configuration_features');
// EFFECT INTENT: log sanitized route error metadata without leaking PII or internals.
    useEffect(() => {
        logger.error('Module Error:', { name: error.name, digest: error.digest });
    }, [error]);
    return (<div role="alert" className="flex flex-col items-center justify-center min-h-96 p-8 bg-card border border-border rounded-xl shadow-card" data-testid="superadmin_platform_configuration_features-error-superadmin-features-error-error">
      <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true"/>
      </div>
      <h1 className="text-xl font-bold text-text-primary mb-2">{t('ui.failed_to_load_view_9169dbe')}</h1>
      <p className="text-text-secondary text-sm max-w-md text-center mb-6">
        {t('ui.an_unexpected_error_occurred_while_rendering_thi_4e81493')}
      </p>
      <button type="button" onClick={reset} className="min-h-11 flex items-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-6 py-2.5 rounded-lg font-medium motion-safe:transition-colors shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer" data-testid="superadmin_platform_configuration_features-error-features-error-try-again">
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true"/>
        {t('ui.try_again_94b8c58')}
      </button>
    </div>);
}
