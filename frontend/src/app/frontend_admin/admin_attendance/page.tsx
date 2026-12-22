// RESPONSIBILITY: Redirects the admin_attendance domain root to the canonical attendance_dashboard leaf.
// DATA FLOW: Next.js route entry → ADMIN_ATTENDANCE_DASHBOARD_ROUTES.ROOT → attendance_dashboard/page.tsx.

import { redirect } from 'next/navigation';
import { ADMIN_ATTENDANCE_DASHBOARD_ROUTES } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/config/admin_attendance_dashboard.url_config';

/** Domain entry redirects to its autonomous feature leaf. Only canonical leaf routes are supported. */
export default function AdminAttendanceDomainRedirect() {
  redirect(ADMIN_ATTENDANCE_DASHBOARD_ROUTES.ROOT);
}
