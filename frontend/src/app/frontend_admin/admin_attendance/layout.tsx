"use client";
// Attendance domain shell: keeps Attendance free of report tabs while rendering the Reports navigation strip on report routes.
import { usePathname } from 'next/navigation';
import AdminReportsDomainSubNav from '@/app/frontend_admin/admin_navigation/components/reports_nav/AdminReportsDomainSubNav';
import { isAdminReportPathname } from '@/app/frontend_admin/admin_navigation/constants/AdminNavigationShellNavConstants';

export default function AdminAttendanceDomainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isReport = isAdminReportPathname(pathname);

  return (
    <div className="min-h-full bg-page text-text-primary trainer-aurora-canvas">
      {isReport ? <AdminReportsDomainSubNav /> : null}
      {children}
    </div>
  );
}
