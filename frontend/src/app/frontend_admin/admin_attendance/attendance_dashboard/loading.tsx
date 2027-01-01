"use client";
// RESPONSIBILITY: Skeleton loading UI for Admin Attendance page — mimics KPIs + chart + toolbar + table layout.
// DATA FLOW: Next.js route suspense boundary → AdminAttendanceLoading → accessible status + layout-matched skeletons.

import { useTranslations } from 'next-intl';

/**
 * @description Reserves explicit dimensions matching KPIs, chart, and table so CLS stays below 0.1 during route transitions.
 */
export default function AdminAttendanceLoading() {
  const t = useTranslations();
  return (
    <div className="p-4 sm:p-6 space-y-5" aria-busy="true" data-testid="admin_attendance-loading-state">
      <p role="status" aria-live="polite" className="sr-only">
        {t('attendance.AdminAuditRepair.loadingAttendance')}
      </p>
      <div aria-hidden="true" className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((index) => (
            <div
              key={`attendance-kpi-skeleton-${index}`}
              className="min-h-24 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base"
            />
          ))}
        </div>
        <div className="min-h-64 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
        <div className="bg-skeleton-base rounded-xl border border-border p-4 space-y-4">
          <div className="flex gap-3 flex-wrap">
            <div className="min-h-11 flex-1 min-w-48 bg-card rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
            <div className="min-h-11 w-36 bg-card rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
            <div className="min-h-11 w-36 bg-card rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
            <div className="min-h-11 w-44 bg-card rounded-xl motion-safe:animate-pulse motion-safe:duration-base" />
          </div>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((index) => (
              <div
                key={`attendance-row-skeleton-${index}`}
                className="min-h-12 bg-card rounded-lg motion-safe:animate-pulse motion-safe:duration-base"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
