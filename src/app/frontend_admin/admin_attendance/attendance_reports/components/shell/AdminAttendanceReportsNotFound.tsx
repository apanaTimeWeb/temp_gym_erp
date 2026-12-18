"use client";
// RESPONSIBILITY: Reusable 404 Not Found template for attendance_reports.
// DATA FLOW: not-found boundary → ADMIN_ATTENDANCE_REPORTS_ROUTES.DASHBOARD return navigation.

import { AlertCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { ADMIN_ATTENDANCE_REPORTS_ROUTES } from '@/app/frontend_admin/admin_attendance/attendance_reports/config/admin_attendance_reports.url_config';
import type { AdminAttendanceReportsNotFoundProps } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsShellContractTypes';

/** @description Renders branded 404 view using URL-config return link and semantic tokens. */
export default function AdminAttendanceReportsNotFound({
  title,
  description,
  returnLink = ADMIN_ATTENDANCE_REPORTS_ROUTES.DASHBOARD,
  returnText,
}: AdminAttendanceReportsNotFoundProps) {
  const t = useTranslations();
  const resolvedTitle = title ?? t('admin_layout.AdminNavigationLayoutNotFound.title');
  const resolvedDescription = description ?? t('admin_layout.AdminNavigationLayoutNotFound.description');
  const resolvedReturnText = returnText ?? t('admin_layout.AdminNavigationLayoutNotFound.returnToDashboard');

  return (
    <div className="min-h-96 flex flex-col items-center justify-center text-center p-6 bg-card rounded-2xl border border-border mt-4">
      <AlertCircle className="text-secondary mb-4" size={18} strokeWidth={2} aria-hidden="true" />
      <h3 className="text-lg font-bold text-text-primary mb-2">{resolvedTitle}</h3>
      <p className="text-secondary mb-6">{resolvedDescription}</p>
      <Link
        data-testid="admin_navigation-admin-not-found-navigate"
        href={returnLink}
        className="min-h-11 min-w-11 inline-flex items-center justify-center px-4 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {resolvedReturnText}
      </Link>
    </div>
  );
}
