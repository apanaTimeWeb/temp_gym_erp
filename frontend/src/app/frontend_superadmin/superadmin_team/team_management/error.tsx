// RESPONSIBILITY: Route-level Superadmin recovery boundary for team_management.
'use client';

import { useEffect } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminRouteErrorProps } from '@/app/frontend_superadmin/superadmin_team/team_management/types/superadmin_team_management_route_error.types';

/**
 * @description Renders the route-segment error boundary for team_management with sanitized logging and retry recovery.
 * @dependencies Uses centralized logger and semantic design tokens.
 * @edge-case Logs only non-PII module and digest metadata without exposing raw technical stack traces.
 */
export default function Error({ error, reset }: SuperadminRouteErrorProps) {
  const t = useTranslations('superadmin_team');

  // EFFECT INTENT: Log non-PII route error metadata without exposing raw stack traces.
  useEffect(() => {
    logger.error('Superadmin team_management route error', {
      module: 'superadmin_team_management',
      digest: error.digest ?? 'unknown',
    });
  }, [error]);

  return (
    <div className="flex min-h-80 items-center justify-center" data-testid="superadmin_team-error-team-error-error">
      <div className="max-w-md rounded-xl border border-border bg-card p-6 sm:p-8 text-center shadow-card" role="alert">
        <h1 className="text-page-title font-semibold text-text-primary">
          {t('ui.this_superadmin_page_needs_another_try_f215438a')}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {t('ui.the_platform_could_not_load_this_section_saf_ae631285')}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-md bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base min-h-11 min-w-11 cursor-pointer"
          data-testid="superadmin_team-error-team-error-try-again"
        >
          {t('ui.try_again_d876a9fe')}
        </button>
      </div>
    </div>
  );
}
