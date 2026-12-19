// RESPONSIBILITY: Renders/orchestrates error within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminSupportTicketsManagementNextErrorProps } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/types/superadmin_support_tickets_management_next_error_props.types';

/**
 * @description Renders the route-segment error boundary for the owning Superadmin route and exposes a recoverable retry action.
 * @dependencies Uses the existing module logger and approved semantic design tokens; no feature business data is owned here.
 * @edge-case Avoids exposing raw error internals while keeping retry and recovery available after render failures.
 */
export default function ErrorBoundary({ error, reset }: SuperadminSupportTicketsManagementNextErrorProps) {
  const t = useTranslations('superadmin_support_tickets');

  // EFFECT INTENT: Log route-level render exception once per failure event without exposing internal error text in the UI.
  useEffect(() => {
    logger.error('Module Error:', { name: error.name, digest: error.digest });
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center min-h-96 p-8 bg-card border border-border rounded-xl shadow-card"
      data-testid="superadmin_support_tickets-error-superadmin-tickets-error-error"
    >
      <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mb-4">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-bold text-text-primary mb-2">{t('ui.failed_to_load_view_4cb88f0')}</h2>
      <p className="text-text-secondary text-sm max-w-md text-center mb-6">
        {t('ui.an_unexpected_error_occurred_while_rendering_thi_503d2ea')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-6 py-2.5 rounded-lg font-medium motion-safe:transition-colors shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
        data-testid="superadmin_support_tickets-error-tickets-error-try-again"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('ui.try_again_bb14de8')}</span>
      </button>
    </div>
  );
}
