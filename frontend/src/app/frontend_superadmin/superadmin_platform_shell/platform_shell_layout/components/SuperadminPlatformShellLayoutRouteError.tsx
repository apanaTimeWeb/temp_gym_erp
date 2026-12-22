'use client';
// RESPONSIBILITY: Shared App Router error surface for role-owned child routes; never exposes raw exceptions.
import { useEffect } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminNextErrorProps } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/types/superadmin_platform_shell_layout_infrastructure.types';

/**
 * @description Renders the localized route-level recovery state used by role-owned App Router error boundaries.
 * @dependencies Uses only the role translation namespace, @/lib/logger for sanitized telemetry, and caller-provided reset callback.
 * @edge-case Logs only non-sensitive error metadata (name, hasDigest) so raw exception messages and stack traces never leak to UI or logs.
 */
export default function SuperadminPlatformShellLayoutRouteError({ error, reset }: SuperadminNextErrorProps) {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');

  // EFFECT INTENT: Report route-level render error metadata safely without raw message/stack/PII.
  // EFFECT DEPENDENCIES: Re-runs only when the caught error instance changes.
  useEffect(() => {
    logger.error('Superadmin layout route error boundary activated', {
      name: error.name,
      hasDigest: Boolean(error.digest),
    });
  }, [error]);

  return (
    <main className="flex min-h-96 items-center justify-center p-6" aria-labelledby="SuperadminPlatformShellLayoutStyles-route-error-title" data-testid="SuperadminPlatformShellLayoutStyles-superadmin-layout-route-error-layout-route-error-error">
      <section className="w-full max-w-lg space-y-4 rounded-xl border border-border bg-overlay p-7 text-center shadow-dialog break-words" role="alert" data-testid="SuperadminPlatformShellLayoutStyles-superadmin-layout-route-error-SuperadminPlatformShellLayoutStyles-route-error-state">
        <h1 id="SuperadminPlatformShellLayoutStyles-route-error-title" className="text-page-title font-semibold text-text-primary">{t('ui.error_title')}</h1>
        <p className="text-sm text-text-secondary">{t('ui.error_description')}</p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="SuperadminPlatformShellLayoutStyles-superadmin-layout-route-error-SuperadminPlatformShellLayoutStyles-route-error-retry"
        >
          {t('ui.retry')}
        </button>
      </section>
    </main>
  );
}
