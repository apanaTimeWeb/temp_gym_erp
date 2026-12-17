// RESPONSIBILITY: Route-segment error fallback exposing safe localized retry without internal error details.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminAffiliatesManagementNextErrorProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_next_error_props.types';

/**
 * @description Renders recoverable route error UI without exposing internal error details or stacks.
 * @dependencies Uses logger, next-intl, and semantic design tokens.
 * @edge-case Logs error metadata once per failure instance and focuses Retry button cleanly.
 */
export default function ErrorBoundary({ error, reset }: SuperadminAffiliatesManagementNextErrorProps) {
  const t = useTranslations('superadmin_affiliates');

  // EFFECT: Logs non-PII route failure event whenever the captured error instance changes.
  useEffect(() => {
    logger.error('affiliates_management route error', { name: error.name, digest: error.digest });
  }, [error]);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-96 p-6 sm:p-8 bg-card border border-border rounded-2xl shadow-card text-center"
      role="alert"
      data-testid="superadmin_affiliates-error-superadmin-affiliates-error-error"
    >
      <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h2 className="text-section-title font-bold text-text-primary mb-2">{t('ui.failed_to_load_view_34be2c7')}</h2>
      <p className="text-text-secondary text-sm max-w-md mb-6">
        {t('ui.an_unexpected_error_occurred_while_rendering_thi_3176cb3')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-6 py-2.5 rounded-lg font-medium motion-safe:transition-colors motion-safe:duration-base shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
        data-testid="superadmin_affiliates-error-affiliates-error-try-again"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.try_again_cb9ee45')}
      </button>
    </div>
  );
}
