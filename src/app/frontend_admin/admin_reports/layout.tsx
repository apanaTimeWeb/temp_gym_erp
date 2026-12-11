"use client";
// Reports domain shell: exposes the consolidated cross-domain Reports navigation exclusively under Reports.
import type { ReactNode } from 'react';
import AdminReportsDomainSubNav from '@/app/frontend_admin/admin_navigation/components/reports_nav/AdminReportsDomainSubNav';

export default function AdminReportsDomainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full bg-page text-text-primary trainer-aurora-canvas">
      <AdminReportsDomainSubNav />
      {children}
    </div>
  );
}
