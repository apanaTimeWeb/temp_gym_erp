"use client";
// RESPONSIBILITY: Route error fallback renderer distinguishing 403 permission denial from generic failures.
// DATA FLOW: error boundary → sanitized monitoring log + URL-config dashboard link or reset retry.

import { StatusCodes } from 'http-status-codes';
import { LayoutDashboard, RefreshCw, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect } from 'react';
import { ADMIN_ATTENDANCE_REPORTS_ROUTES } from '@/app/frontend_admin/admin_attendance/attendance_reports/config/admin_attendance_reports.url_config';
import type { AdminErrorFallbackProps } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsErrorFallbackTypes';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_attendance/attendance_reports/utils/AdminAttendanceReportsMonitoring';

/** Determines whether an error boundary failure represents HTTP 403 FORBIDDEN access denial. */
export function isAdminForbiddenError(
  error: Error & { status?: number; statusCode?: number; response?: { status?: number }; code?: string },
): boolean {
  return (
    error.status === StatusCodes.FORBIDDEN ||
    error.statusCode === StatusCodes.FORBIDDEN ||
    error.response?.status === StatusCodes.FORBIDDEN ||
    error.code === 'FORBIDDEN'
  );
}

/** @description Renders non-technical 403 or generic error recovery UI without exposing stack traces. */
export default function AdminAttendanceReportsErrorFallback({ error, reset, moduleName }: AdminErrorFallbackProps) {
  const t = useTranslations();

  // EFFECT: Report sanitized module context once on new error instances.
  useEffect(() => {
    logErrorToMonitoring(error, { module: moduleName });
  }, [error, moduleName]);

  if (isAdminForbiddenError(error as Error & { status?: number; statusCode?: number; response?: { status?: number }; code?: string })) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-5 p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-warning-bg flex items-center justify-center" data-testid="admin_navigation-adminshared-status-1">
          <ShieldOff size={18} className="text-warning-text" strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-lg font-bold text-text-primary">{t('admin_layout.AdminNavigationLayoutErrorFallback.text_1647b9db6c')}</p>
          <p className="text-sm text-secondary max-w-sm" data-testid={`admin_navigation-admin-error-fallback-${moduleName}-forbidden-error`} role="alert">
            {t('admin_layout.AdminNavigationLayoutErrorFallback.text_f329d9bd73')}{' '}
            {t('admin_layout.AdminNavigationLayoutErrorFallback.text_1807102ea0')}
          </p>
        </div>
        <Link
          data-testid="admin_navigation-admin-error-fallback-back"
          href={ADMIN_ATTENDANCE_REPORTS_ROUTES.DASHBOARD}
          className="flex min-h-11 min-w-11 items-center gap-2 px-5 py-2.5 bg-card border border-border-input rounded-xl text-sm font-medium text-text-primary hover:bg-input motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          <LayoutDashboard size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('admin_layout.AdminNavigationLayoutErrorFallback.text_8fb719081e')}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-6 text-center">
      <p className="text-base font-semibold text-text-primary" data-testid={`admin_navigation-admin-error-fallback-${moduleName}-generic-error`} role="alert">
        {t('admin_layout.AdminNavigationLayoutErrorFallback.text_af14db2628')}
      </p>
      <p className="text-sm text-secondary max-w-sm">
        {t('admin_layout.AdminNavigationLayoutErrorFallback.text_5440beb3f9')}
      </p>
      <button
        type="button"
        onClick={reset}
        className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary font-semibold rounded-xl text-sm hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out min-h-11 min-w-11 motion-safe:active:scale-95"
        data-testid="admin_navigation-admin-error-fallback-back-2"
      >
        <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('admin_layout.AdminNavigationLayoutErrorFallback.text_cef2fe093b')}</span>
      </button>
    </div>
  );
}
