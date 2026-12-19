// RESPONSIBILITY: Renders/orchestrates error within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the superadmin_platform_configuration_integrations route-segment error fallback and provides the documented recovery path.
import { useEffect } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminPlatformConfigurationIntegrationsRouteErrorProps } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/types/superadmin_platform_configuration_integrations_management_route_error.types';

/**
 * @description Route-level Superadmin recovery boundary.
 * @dependencies Consumes the owning feature contract and approved global zero-business UI/infrastructure only.
 * @edge-case Preserves documented loading, empty, error, retry, keyboard, responsive, and repeated-action behavior where applicable.
 */
export default function Error({ error, reset }: SuperadminPlatformConfigurationIntegrationsRouteErrorProps) {
  const t = useTranslations('superadmin_platform_configuration_integrations');

  // EFFECT INTENT: Emit sanitized route error telemetry when Next.js error boundary captures an unhandled exception.
  useEffect(() => {
    if (error) {
      logger.error('Superadmin integrations route error boundary triggered', {
        name: error.name,
        digest: error.digest,
      });
    }
  }, [error]);

  return (
    <div role="alert" className="flex min-h-80 items-center justify-center" data-testid="superadmin_platform_configuration_integrations-error-superadmin-integrations-error-error">
      <div className="max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-card">
        <h1 className="text-lg font-semibold text-text-primary">{t('ui.this_superadmin_page_needs_another_try_27b0a20')}</h1>
        <p className="mt-2 text-sm text-text-secondary">{t('ui.the_platform_could_not_load_this_section_safely_f44cc21')}</p>
        <button
          type="button"
          onClick={reset}
          className="min-h-11 mt-5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
          data-testid="superadmin_platform_configuration_integrations-error-integrations-error-try-again"
        >
          {t('ui.try_again_5d1183a')}
        </button>
      </div>
    </div>
  );
}
