"use client";
// RESPONSIBILITY: Route entry for the independently navigable Admin Attendance Reports view.
// DATA FLOW: URL filter state & branch selector → useAdminAttendanceReportsLogic → Table & contract-gated export controls.

import { Download, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import AdminAttendanceReportsTable from '@/app/frontend_admin/admin_attendance/attendance_reports/components/attendance/AdminAttendanceReportsTable';
import { AdminAttendanceReportsDateFilterDropdown } from '@/app/frontend_admin/admin_attendance/attendance_reports/components/date_filter/AdminAttendanceReportsDateFilterDropdown';
import { AdminAttendanceReportsSearchableDropdown } from '@/app/frontend_admin/admin_attendance/attendance_reports/components/searchable_dropdown/AdminAttendanceReportsSearchableDropdown';
import {
  ADMIN_ATTENDANCE_REPORTS_EXPORT_AVAILABLE,
  EXPORT_FORMAT_OPTIONS,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/constants/AdminAttendanceReportsConstants';
import { useAdminAttendanceReportsBranchReference } from '@/app/frontend_admin/admin_attendance/attendance_reports/hooks/useAdminAttendanceReportsBranchReference';
import { useAdminAttendanceReportsLogic } from '@/app/frontend_admin/admin_attendance/attendance_reports/hooks/useAdminAttendanceReportsLogic';
import { useAdminAttendanceReportsStore } from '@/app/frontend_admin/admin_attendance/attendance_reports/state/useAdminAttendanceReportsStore';
import type { AdminAttendanceReportsBranchReference } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsBranchReferenceTypes';

/** @description Admin Attendance Report page composing branch filter, date range selector, export controls, and summary/heatmap tables. */
export default function AdminAttendanceReportPage() {
  const t = useTranslations();
  const { selectedGymId, setSelectedGymId } = useAdminAttendanceReportsStore();
  const { data: branches = [] } = useAdminAttendanceReportsBranchReference();
  const { exportStatus, handleExport, isDateRangeValid } = useAdminAttendanceReportsLogic();

  const options = [
    { value: 'all', label: t('reports.AdminAuditRepair.allGyms') },
    ...(branches as AdminAttendanceReportsBranchReference[]).map((branch) => ({
      value: branch.id,
      label: branch.name,
    })),
  ];

  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <h1 className="text-page-title font-extrabold text-text-primary">{t('reports.static.attendance')}</h1>
      </div>

      <section
        className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-card"
        aria-label={t('reports.admin_reports_main.filterSectionLabel')}
      >
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="w-full sm:w-52">
            <AdminAttendanceReportsSearchableDropdown
              options={options}
              value={selectedGymId}
              onChange={(value) => setSelectedGymId(String(value))}
              placeholder={t('reports.admin_reports_main.text_1ea6687cfe')}
              testId="admin-reports-scope-branch"
            />
          </div>
          <AdminAttendanceReportsDateFilterDropdown />
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {EXPORT_FORMAT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => { void handleExport(option.value); }}
              disabled={!ADMIN_ATTENDANCE_REPORTS_EXPORT_AVAILABLE || exportStatus === 'pending' || !isDateRangeValid}
              className="inline-flex min-h-11 min-w-36 items-center justify-center gap-2 rounded-lg border border-border-input bg-input px-3 text-sm font-medium text-text-primary hover:bg-surface-hover disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid={`admin-reports-export-${option.value}`}
            >
              {exportStatus === 'pending' ? (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Download size={18} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{t(option.value === 'pdf' ? 'reports.admin_reports_main.exportPdf' : 'reports.admin_reports_main.exportCsv')}</span>
            </button>
          ))}
        </div>

        {!ADMIN_ATTENDANCE_REPORTS_EXPORT_AVAILABLE ? (
          <p className="w-full text-sm text-secondary" role="status" aria-live="polite">
            {t('admin_attendance_reports.exportContractBlocked')}
          </p>
        ) : null}
      </section>

      {!isDateRangeValid ? (
        <p role="alert" className="rounded-lg border border-warning bg-warning-bg p-3 text-sm text-warning-text font-medium">
          {t('reports.admin_reports_main.dateRangeInvalid')}
        </p>
      ) : null}

      <section aria-label={t('reports.admin_reports_main.dataSectionLabel')}>
        <AdminAttendanceReportsTable />
      </section>
    </main>
  );
}
