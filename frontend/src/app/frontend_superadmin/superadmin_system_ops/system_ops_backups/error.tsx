// RESPONSIBILITY: Renders/orchestrates error within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { logger } from '@/lib/logger';

import { SUPERADMIN_SYSTEM_OPS_BACKUPS_ROUTES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/config/superadmin_system_ops_backups.url_config';

import type { SuperadminSystemOpsBackupsNextErrorProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/types/superadmin_system_ops_backups_next_error_props.types';

/**
 * @description Provides a module-branded recoverable error boundary for this route segment.
 * @dependencies Uses only the module locale contract, centralized route configuration, logger, and semantic design tokens.
 * @edge-case Never exposes raw errors; reset() remains the primary recovery action and module navigation remains available.
 */
export default function ErrorBoundary({ error, reset }: SuperadminSystemOpsBackupsNextErrorProps) {
  const t = useTranslations('superadmin_system_ops_backups');
  useEffect(() => {
    logger.error('system_ops_backups route error boundary caught error', {
      name: error?.name || 'Error',
      digest: error?.digest,
    });
  }, [error]);
  return (
    <div
      role="alert"
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-card"
      data-testid="superadmin_system_ops_backups-error-superadmin_system_ops_backups-error-state"
    >
      <div
        className="flex h-16 w-16 items-center justify-center rounded-full bg-danger-bg"
        aria-hidden="true"
        data-testid="superadmin_system_ops_backups-error-ops-backups-error-error"
      >
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" />
      </div>
      <h2 className="text-xl font-bold text-text-primary">{t('ui.route_error_title')}</h2>
      <p className="max-w-md text-sm text-text-secondary">{t('ui.route_error_description')}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          data-testid="superadmin_system_ops_backups-error-superadmin_system_ops_backups-error-retry"
          className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
        >
          <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('ui.error_retry')}</span>
        </button>
        <Link
          href={SUPERADMIN_SYSTEM_OPS_BACKUPS_ROUTES.CANONICAL_LEAF}
          data-testid="superadmin_system_ops_backups-error-superadmin_system_ops_backups-error-back"
          className="inline-flex min-h-11 min-w-11 items-center rounded-lg border border-border bg-transparent px-4 py-2 text-sm font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
        >
          {t('ui.back_to_module')}
        </Link>
      </div>
    </div>
  );
}
