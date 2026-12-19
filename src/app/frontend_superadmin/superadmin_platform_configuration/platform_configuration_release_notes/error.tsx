// RESPONSIBILITY: Route-segment error boundary for platform_configuration_release_notes with sanitized telemetry and recovery action.
'use client';

import { useEffect } from 'react';

import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminPlatformConfigurationReleaseNotesRouteErrorProps } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/types/superadmin_platform_configuration_release_notes_route_error.types';

export default function Error({ error, reset }: SuperadminPlatformConfigurationReleaseNotesRouteErrorProps) {
  const t = useTranslations('superadmin_platform_configuration_release_notes');

  // EFFECT INTENT: Emit sanitized route error telemetry without forwarding user or backend message strings.
  useEffect(() => {
    logger.error('Superadmin release notes route error boundary triggered', {
      name: error.name,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="flex min-h-80 items-center justify-center p-4" data-testid="platform_configuration_release_notes-route-error">
      <div role="alert" className="w-full max-w-md rounded-xl border border-border bg-danger-bg p-6 text-center shadow-card">
        <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-card text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-danger-text">{t('ui.feature_data_could_not_be_loaded_2c1bc05')}</h1>
        <button
          type="button"
          onClick={reset}
          className="mt-4 min-h-11 min-w-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors"
        >
          {t('ui.try_again_94b8c58')}
        </button>
      </div>
    </div>
  );
}
