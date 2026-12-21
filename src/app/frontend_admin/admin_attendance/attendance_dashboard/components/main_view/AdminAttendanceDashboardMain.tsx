"use client";
// RESPONSIBILITY: Root client orchestrator for Admin Attendance. Composes KPIs, trend chart, toolbar, member and staff views.
// DATA FLOW: feature data/state and user input → AdminAttendanceDashboardMain → accessible UI/events routed to owning hooks.

import { RefreshCw, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type KeyboardEvent } from 'react';
import AdminAttendanceKPIs from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/kpis/AdminAttendanceDashboardKPIs';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/searchable_dropdown/AdminAttendanceDashboardSearchableDropdown';
import AdminAttendanceDashboardSectionErrorBoundary from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/shell/AdminAttendanceDashboardSectionErrorBoundary';
import AdminAttendanceTable from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/table/AdminAttendanceDashboardTable';
import AdminAttendanceStaffManagerTable from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/table/AdminAttendanceStaffManagerTable';
import AdminAttendanceToolbar from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/toolbar/AdminAttendanceDashboardToolbar';
import AdminAttendanceTrendChart from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/trend_chart/AdminAttendanceDashboardTrendChart';
import { DATE_RANGE_OPTIONS } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import { useAdminAttendanceLogic } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardLogic';
import { useAdminAttendanceStore } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/state/useAdminAttendanceDashboardStore';
import type {
  AdminAttendanceViewTab,
  DateRangeFilter,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';

/**
 * @description Root orchestrator for Admin Attendance overview, trend analytics, and Member vs Staff logs.
 * @dependencies Consumes AdminAttendanceKPIs, AdminAttendanceTrendChart, AdminAttendanceToolbar, AdminAttendanceTable, AdminAttendanceStaffManagerTable.
 * @edge-case Preserves independent section error retries and isolates client state from server state.
 */
export default function AdminAttendanceDashboardMain() {
  const t = useTranslations();
  const { dateRange, setDateRange } = useAdminAttendanceStore();
  const [attendanceView, setAttendanceView] = useState<AdminAttendanceViewTab>('members');

  const { status, error, summaryStatus, summaryError, trendStatus, trendError, loadAll, retrySummary, retryTrend } =
    useAdminAttendanceLogic();

  const sectionErrorTitle = t('attendance.shared.sectionError.title');
  const sectionErrorDescription = t('attendance.shared.sectionError.description');
  const retryLabel = t('attendance.admin_attendance_main.text_9f5cd8a2e8');

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: AdminAttendanceViewTab) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: AdminAttendanceViewTab = current === 'members' ? 'staff' : 'members';
      setAttendanceView(next);
      document.getElementById(`attendance-tab-${next}`)?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setAttendanceView('members');
      document.getElementById('attendance-tab-members')?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      setAttendanceView('staff');
      document.getElementById('attendance-tab-staff')?.focus();
    }
  };

  return (
    <div className="min-h-full pb-10 bg-page text-text-primary">
      {/* Persistent Notice Banner */}
      <div className="mx-4 sm:mx-6 mt-4 flex items-center gap-2.5 px-4 py-2.5 bg-info-bg border border-info rounded-xl">
        <ShieldAlert size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
        <p className="text-xs text-info-text font-medium">{t('attendance.admin_attendance_main.text_480de365cc')}</p>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        {/* Top Header & Global Period Control (no overflow-hidden so dropdown portal/menu never clips) */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-page-title font-extrabold text-text-primary">
              {t('attendance.admin_attendance_main.pageHeading')}
            </h1>
            <p className="text-sm text-secondary mt-1">{t('attendance.admin_attendance_main.pageSubtitle')}</p>
          </div>
          <div className="w-full sm:w-56 shrink-0">
            <AdminNavigationLayoutSearchableDropdown
              options={DATE_RANGE_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
              value={dateRange}
              onChange={(val) => setDateRange(val as DateRangeFilter)}
              placeholder={t('attendance.admin_attendance_main.periodPlaceholder')}
              ariaLabel={t('attendance.admin_attendance_main.periodAria')}
              testId="admin-attendance-global-period-select"
            />
          </div>
        </div>

        {status === 'error' ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 bg-danger-bg border border-danger rounded-xl px-4 py-3">
            <p className="text-sm text-danger-text">{error}</p>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="motion-safe:transition-all motion-safe:duration-base ease-in-out flex items-center gap-1.5 text-xs font-semibold text-danger-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95"
              data-testid="admin_attendance-admin_attendance-main-click"
            >
              <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('attendance.admin_attendance_main.text_9f5cd8a2e8')}</span>
            </button>
          </div>
        ) : null}

        {summaryStatus === 'error' ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3">
            <p className="text-sm text-danger-text">{summaryError || t('attendance.AdminAttendanceError.text_b304c3222c')}</p>
            <button
              type="button"
              onClick={() => void retrySummary()}
              className="min-h-11 rounded px-3 text-xs font-semibold text-danger-text underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="attendance-dashboard-attendance-dashboard-main-retry-summary"
            >
              {t('attendance.admin_attendance_main.text_9f5cd8a2e8')}
            </button>
          </div>
        ) : null}

        {trendStatus === 'error' ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3">
            <p className="text-sm text-danger-text">{trendError || t('attendance.AdminAttendanceError.text_b304c3222c')}</p>
            <button
              type="button"
              onClick={() => void retryTrend()}
              className="min-h-11 rounded px-3 text-xs font-semibold text-danger-text underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="attendance-dashboard-attendance-dashboard-main-retry-trend"
            >
              {t('attendance.admin_attendance_main.text_9f5cd8a2e8')}
            </button>
          </div>
        ) : null}

        <AdminAttendanceDashboardSectionErrorBoundary
          sectionName="kpis"
          errorTitle={sectionErrorTitle}
          errorDescription={sectionErrorDescription}
          retryLabel={retryLabel}
        >
          <AdminAttendanceKPIs />
        </AdminAttendanceDashboardSectionErrorBoundary>

        <AdminAttendanceDashboardSectionErrorBoundary
          sectionName="trend_chart"
          errorTitle={sectionErrorTitle}
          errorDescription={sectionErrorDescription}
          retryLabel={retryLabel}
        >
          <AdminAttendanceTrendChart />
        </AdminAttendanceDashboardSectionErrorBoundary>

        <div className="space-y-4">
          <div className="bg-card rounded-2xl border border-border p-4 sm:p-5 space-y-4 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0">
                <p className="text-section-title font-bold text-text-primary">
                  {attendanceView === 'members'
                    ? t('attendance.admin_attendance_main.text_28a8490d8e')
                    : t('attendance.staff.sectionTitle')}
                </p>
                <p className="text-xs text-secondary mt-0.5">
                  {attendanceView === 'members'
                    ? t('attendance.admin_attendance_main.membersSubtitle')
                    : t('attendance.staff.sectionSubtitle')}
                </p>
              </div>
              <div
                role="tablist"
                aria-label={t('attendance.admin_attendance_main.viewSwitcherAria')}
                className="flex flex-wrap items-center gap-1 border border-border rounded-xl p-1 bg-surface-highlight"
              >
                <button
                  id="attendance-tab-members"
                  type="button"
                  role="tab"
                  aria-selected={attendanceView === 'members'}
                  aria-controls="attendance-tabpanel-members"
                  tabIndex={attendanceView === 'members' ? 0 : -1}
                  onKeyDown={(e) => handleTabKeyDown(e, 'members')}
                  onClick={() => setAttendanceView('members')}
                  className={`min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    attendanceView === 'members'
                      ? 'bg-card text-text-primary shadow-card border border-primary'
                      : 'text-secondary hover:text-text-primary'
                  }`}
                >
                  {t('attendance.admin_attendance_main.memberTab')}
                </button>
                <button
                  id="attendance-tab-staff"
                  type="button"
                  role="tab"
                  aria-selected={attendanceView === 'staff'}
                  aria-controls="attendance-tabpanel-staff"
                  tabIndex={attendanceView === 'staff' ? 0 : -1}
                  onKeyDown={(e) => handleTabKeyDown(e, 'staff')}
                  onClick={() => setAttendanceView('staff')}
                  className={`min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    attendanceView === 'staff'
                      ? 'bg-card text-text-primary shadow-card border border-primary'
                      : 'text-secondary hover:text-text-primary'
                  }`}
                >
                  {t('attendance.admin_attendance_main.staffTab')}
                </button>
              </div>
            </div>
            {attendanceView === 'members' ? <AdminAttendanceToolbar /> : null}
          </div>

          {attendanceView === 'members' ? (
            <div id="attendance-tabpanel-members" role="tabpanel" aria-labelledby="attendance-tab-members">
              <AdminAttendanceDashboardSectionErrorBoundary
                sectionName="member_table"
                errorTitle={sectionErrorTitle}
                errorDescription={sectionErrorDescription}
                retryLabel={retryLabel}
              >
                <AdminAttendanceTable />
              </AdminAttendanceDashboardSectionErrorBoundary>
            </div>
          ) : (
            <div id="attendance-tabpanel-staff" role="tabpanel" aria-labelledby="attendance-tab-staff" className="bg-card rounded-2xl border border-border p-4 sm:p-5 shadow-card">
              <AdminAttendanceDashboardSectionErrorBoundary
                sectionName="staff_table"
                errorTitle={sectionErrorTitle}
                errorDescription={sectionErrorDescription}
                retryLabel={retryLabel}
              >
                <AdminAttendanceStaffManagerTable />
              </AdminAttendanceDashboardSectionErrorBoundary>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
