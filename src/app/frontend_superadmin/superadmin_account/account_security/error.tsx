// RESPONSIBILITY: Renders the route-segment error fallback for account_security with localized retry recovery.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

interface SuperadminAccountSecurityErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * @description Renders the route-segment error boundary for account_security and exposes a recoverable retry action.
 * @dependencies Uses centralized logger and semantic design tokens; no feature business state is owned here.
 * @edge-case Logs only non-PII module and digest metadata without exposing raw technical stack traces.
 */
export default function SuperadminAccountSecurityError({ error, reset }: SuperadminAccountSecurityErrorProps) {
  const t = useTranslations('superadmin_account_security');

  // EFFECT INTENT: Report route error metadata (without exposing raw stack/PII) to centralized logger when error changes.
  useEffect(() => {
    logger.error('Superadmin account_security route error', {
      module: 'superadmin_account_security',
      digest: error.digest ?? 'unknown',
    });
  }, [error]);

  return (
    <div
      role="alert"
      data-testid="superadmin_account_security-error-boundary"
      className="flex flex-col items-center justify-center min-h-80 rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
    >
      <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h2 className="text-section-title font-bold text-text-primary mb-2">{t('ui.failed_to_load_view_4dcd10b')}</h2>
      <p className="text-text-secondary text-sm max-w-md mb-6">{t('ui.profile_could_not_be_loaded')}</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover px-5 py-2.5 text-sm font-semibold text-on-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.retry_profile')}
      </button>
    </div>
  );
}
