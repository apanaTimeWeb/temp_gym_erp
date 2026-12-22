"use client";
// RESPONSIBILITY: Renders the error boundary for the gyms comparison module.
// DATA FLOW: Next.js route/lifecycle → gyms_comparison/error.tsx

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { ADMIN_GYMS_COMPARISON_ROUTES } from '@/app/frontend_admin/admin_gyms/gyms_comparison/config/admin_gyms_comparison.url_config';
import { logAdminGymsComparisonError } from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonMonitoring';
import { isForbiddenStatusError } from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonSafeError';

export default function AdminGymsComparisonError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations();

  useEffect(() => {
    logAdminGymsComparisonError(error, 'gyms_comparison');
  }, [error]);

  if (isForbiddenStatusError(error)) {
    return (
      <div
        role="alert"
        className="min-h-96 flex flex-col items-center justify-center text-center p-6 bg-card rounded-2xl border border-border mt-4"
        data-testid="admin_gyms_comparison-forbidden-state"
      >
        <AlertTriangle className="text-danger-text mb-4" size={24} strokeWidth={2} aria-hidden="true" />
        <h2 className="text-lg font-bold text-danger-text mb-2">{t('admin_gyms_comparison.access_denied_title')}</h2>
        <p className="text-sm text-secondary max-w-md mb-6">{t('admin_gyms_comparison.access_denied_description')}</p>
        <Link
          href={ADMIN_GYMS_COMPARISON_ROUTES.dashboard}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('admin_gyms_comparison.access_denied_return')}
        </Link>
      </div>
    );
  }

  return (
    <div
      className="min-h-96 flex flex-col items-center justify-center text-center p-6 bg-card rounded-2xl border border-border mt-4"
      data-testid="admin_gyms_comparison-error-state"
    >
      <AlertTriangle className="text-danger-text mb-4" size={24} strokeWidth={2} aria-hidden="true" />
      <h2 className="text-lg font-bold text-text-primary mb-2">{t('admin_gyms_comparison.error_title')}</h2>
      <p className="text-sm text-secondary max-w-md mb-4">{t('admin_gyms_comparison.error_description')}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-colors min-h-11 min-w-11 font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>{t('admin_gyms_comparison.error_retry')}</span>
        </button>
        <Link
          href={ADMIN_GYMS_COMPARISON_ROUTES.branchesDirectory}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-input px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('admin_gyms_comparison.not_found_return')}
        </Link>
      </div>
    </div>
  );
}
