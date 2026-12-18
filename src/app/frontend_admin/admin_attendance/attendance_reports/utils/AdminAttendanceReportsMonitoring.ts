// RESPONSIBILITY: Provides a sanitized adapter boundary for host-owned frontend error monitoring.
// DATA FLOW: error boundary → monitoring utility → host observability adapter.

import type { AdminMonitoringAdapter } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsMonitoringTypes';

let monitoringAdapter: AdminMonitoringAdapter | null = null;

/** Registers the host application's approved observability adapter without credentials or PII. */
export function configureAdminMonitoringAdapter(adapter: AdminMonitoringAdapter | null): void {
  monitoringAdapter = adapter;
}

/** Reports only allow-listed diagnostic fields when the host adapter is installed. */
export function logErrorToMonitoring(error: Error & { digest?: string }, context: { module: string; route?: string }): void {
  if (!monitoringAdapter) return;
  monitoringAdapter.captureException({
    errorName: error.name || 'Error',
    ...(error.digest ? { digest: error.digest } : {}),
    module: context.module,
    ...(context.route ? { route: context.route } : {}),
    timestamp: new Date().toISOString(),
  });
}
