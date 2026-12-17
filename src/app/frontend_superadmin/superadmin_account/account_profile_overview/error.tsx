// RESPONSIBILITY: Renders the route-segment error fallback for account_profile_overview with a localized retry action.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminAccountProfileOverviewNextErrorProps } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview_next_error_props.types';

/**
 * @description Renders the route-segment error boundary for account_profile_overview and exposes a recoverable retry action.
 * @dependencies Uses centralized logger and semantic design tokens; no feature business state is owned here.
 * @edge-case Logs only non-PII module and digest metadata and provides an accessible retry button.
 */
export default function SuperadminAccountProfileOverviewError({
  error,
  reset,
}: SuperadminAccountProfileOverviewNextErrorProps) {
  const t = useTranslations('superadmin_account_profile_overview');

  // EFFECT INTENT: Report route error metadata (without exposing raw stack/PII) to centralized logger when error changes.
  useEffect(() => {
    logger.error('Superadmin account_profile_overview route error', {
      module: 'superadmin_account_profile_overview',
      digest: error.digest ?? 'unknown',
    });
  }, [error]);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-96 p-6 sm:p-8 bg-card border border-border rounded-xl shadow-card text-center"
      data-testid="superadmin_account_profile-error-superadmin-profile-error-error"
      role="alert"
    >
      <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h2 className="text-section-title font-bold text-text-primary mb-2">{t('ui.failed_to_load_view_4dcd10b')}</h2>
      <p className="text-text-secondary text-sm max-w-md mb-6">
        {t('ui.an_unexpected_error_occurred_while_rendering_thi_699ec80')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-6 py-2.5 rounded-lg font-medium motion-safe:transition-colors motion-safe:duration-base shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
        data-testid="superadmin_account_profile-error-profile-error-try-again"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.try_again_5866eb6')}
      </button>
    </div>
  );
}
