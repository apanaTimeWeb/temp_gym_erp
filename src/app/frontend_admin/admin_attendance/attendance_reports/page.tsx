// RESPONSIBILITY: Thin Server Component route entry for Admin Attendance Reports.
// DATA FLOW: Next.js App Router entry → generateMetadata → AdminAttendanceReportsMain client orchestrator.

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminAttendanceReportsMain from '@/app/frontend_admin/admin_attendance/attendance_reports/components/main_view/AdminAttendanceReportsMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin_attendance_reports.shared.metadata');
  return { title: t('title'), description: t('description') };
}

/**
 * @description Server Component entry rendering the isolated AdminAttendanceReportsMain orchestrator.
 */
export default function AdminAttendanceReportPage() {
  return <AdminAttendanceReportsMain />;
}
