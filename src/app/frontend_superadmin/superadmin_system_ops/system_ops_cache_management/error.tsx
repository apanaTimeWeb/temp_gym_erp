// RESPONSIBILITY: Renders/orchestrates error within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

/** @description Route-segment error fallback for system_ops_cache_management without exposing raw stack details. */
export default function SystemOpsCacheManagementError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('superadmin_system_ops_cache_management');

  // EFFECT INTENT: Emit sanitized route error telemetry without forwarding raw error message or stack.
  useEffect(() => {
    logger.error('Superadmin cache management route error boundary triggered', {
      name: error.name,
      digest: error.digest,
    });
  }, [error]);

  return (
    <section className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-card" role="alert">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-danger-bg" aria-hidden="true">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" />
      </div>
      <h2 className="text-lg font-semibold text-text-primary">{t('ui.route_error_title')}</h2>
      <p className="max-w-md text-sm text-text-secondary">{t('ui.route_error_description')}</p>
      <button
        className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        type="button"
        onClick={reset}
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('ui.error_retry')}</span>
      </button>
    </section>
  );
}
