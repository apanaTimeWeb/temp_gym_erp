// RESPONSIBILITY: Renders/orchestrates error within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: error.tsx handles module-level rendering errors.
import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminSystemOpsOverviewNextErrorProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/types/superadmin_system_ops_overview_next_error_props.types';



/**
 * @description Renders the route-segment error boundary for the owning Superadmin route and exposes a recoverable retry action.
 * @dependencies Uses the existing module logger and approved semantic design tokens; no feature business data is owned here.
 * @edge-case Avoids exposing raw error internals while keeping retry and recovery available after render failures.
 */
export default function ErrorBoundary({ error, reset }: SuperadminSystemOpsOverviewNextErrorProps) {
  const t = useTranslations('superadmin_system_ops');
  // EFFECT INTENT: Emit sanitized route error telemetry without forwarding raw error message or stack.
  useEffect(() => {
    logger.error('Superadmin system ops route error boundary triggered', {
      name: error.name,
      digest: error.digest,
    });
  }, [error]);
  return (
    <div role="alert" className="flex min-h-96 flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center shadow-card" data-testid="superadmin_system_ops-error-system-ops-error-error">
      <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-bold text-text-primary mb-2">{t('ui.error_title')}</h1>
      <p className="text-text-secondary text-sm max-w-md text-center mb-6">
        {t('ui.error_description')}
      </p>
      <button type="button" onClick={reset} className="min-h-11 min-w-11 flex items-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-6 py-2.5 rounded-lg font-medium motion-safe:transition-colors motion-safe:duration-base shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95" data-testid="superadmin_system_ops-error-superadmin_system_ops-error-try-again">
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.retry')}
      </button>
    </div>);
}
