"use client";
// RESPONSIBILITY: Renders search input, status filter, branch filter, and date range filter for Admin Member Attendance.
// DATA FLOW: UI input → useAdminAttendanceStore & useAdminAttendanceBranchReference → debounced query params.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/searchable_dropdown/AdminAttendanceDashboardSearchableDropdown';
import {
  ATTENDANCE_STATUS_OPTIONS,
  DATE_RANGE_OPTIONS,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import { useAdminAttendanceBranchReference } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardBranchReference';
import { useAdminAttendanceStore } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/state/useAdminAttendanceDashboardStore';
import type { AdminAttendanceBranchReference } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardBranchReferenceTypes';
import type {
  AdminAttendanceStatusFilter,
  DateRangeFilter,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';

/**
 * @description Renders search input, date range, status, and API-fetched branch filter dropdowns for member attendance.
 * @dependencies Consumes useAdminAttendanceStore, useAdminAttendanceBranchReference, AdminNavigationLayoutSearchableDropdown.
 * @edge-case Shows non-blocking loading status and retry action when branch reference loading fails.
 */
export default function AdminAttendanceDashboardToolbar() {
  const t = useTranslations();

  const {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    branchFilter,
    setBranchFilter,
    dateRange,
    setDateRange,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
  } = useAdminAttendanceStore();
  const branchesQuery = useAdminAttendanceBranchReference();
  const branches = branchesQuery.data ?? [];

  const branchOptions = [
    { value: 'ALL', label: t('attendance.AdminAuditRepair.allBranches') },
    ...(branches as AdminAttendanceBranchReference[]).map((branch) => ({ value: branch.id, label: branch.name })),
  ];

  const isCustom = dateRange === 'CUSTOM';
  const isCustomInvalid = isCustom && Boolean(startDate) && Boolean(endDate) && startDate > endDate;
  const isCustomIncomplete = isCustom && (!startDate || !endDate);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
        <div className="relative flex-1 min-w-full sm:min-w-48">
          <span className="absolute inset-y-0 start-3 flex items-center pointer-events-none">
            <Search size={18} strokeWidth={2} className="text-secondary" aria-hidden="true" />
          </span>
          <input
            type="text"
            placeholder={t('attendance.admin_attendance_toolbar.text_9ecaf04b35')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full ps-9 pe-4 py-2.5 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring placeholder:text-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out min-h-11"
            aria-label={t('attendance.admin_attendance_toolbar.text_617d2d01c3')}
            data-testid="admin_attendance-admin_attendance-toolbar-control"
          />
        </div>
        <div className="w-full sm:w-44">
          <AdminNavigationLayoutSearchableDropdown
            options={DATE_RANGE_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
            value={dateRange}
            onChange={(val) => setDateRange(val as DateRangeFilter)}
            placeholder={t('attendance.admin_attendance_toolbar.text_24345a1437')}
            testId="admin_attendance-admin_attendance-toolbar-change"
          />
        </div>
        <div className="w-full sm:w-44">
          <AdminNavigationLayoutSearchableDropdown
            options={ATTENDANCE_STATUS_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as AdminAttendanceStatusFilter)}
            placeholder={t('attendance.admin_attendance_toolbar.text_6b308de777')}
            testId="admin_attendance-admin_attendance-toolbar-change-2"
          />
        </div>
        <div className="w-full sm:w-48">
          {branchesQuery.isPending ? (
            <p role="status" className="min-h-11 flex items-center text-sm text-secondary" data-testid="attendance-dashboard-attendance-dashboard-toolbar-status-region">
              {t('AdminAttendanceError.loadingBranches')}
            </p>
          ) : branchesQuery.isError ? (
            <div role="alert" className="flex min-h-11 items-center gap-2 text-sm text-danger-text">
              <span>{t('AdminAttendanceError.branchesFailed')}</span>
              <button
                type="button"
                onClick={() => void branchesQuery.refetch()}
                className="min-h-11 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                data-testid="attendance-dashboard-attendance-dashboard-toolbar-admin-attendance-error-retry"
              >
                {t('AdminAttendanceError.retry')}
              </button>
            </div>
          ) : (
            <AdminNavigationLayoutSearchableDropdown
              options={branchOptions}
              value={branchFilter}
              onChange={(val) => setBranchFilter(val as string)}
              placeholder={t('attendance.admin_attendance_toolbar.text_0bf51d9a45')}
              testId="admin_attendance-admin_attendance-toolbar-change-3"
            />
          )}
        </div>
      </div>

      {isCustom ? (
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 flex-wrap">
          <div className="w-full sm:w-48">
            <label htmlFor="attendance-custom-start-date" className="block text-xs font-semibold text-secondary mb-1">
              {t('attendance.admin_attendance_toolbar.customDateStartLabel')}
            </label>
            <input
              id="attendance-custom-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-invalid={isCustomInvalid ? 'true' : 'false'}
              className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
              data-testid="admin_attendance-custom-start-date"
            />
          </div>
          <div className="w-full sm:w-48">
            <label htmlFor="attendance-custom-end-date" className="block text-xs font-semibold text-secondary mb-1">
              {t('attendance.admin_attendance_toolbar.customDateEndLabel')}
            </label>
            <input
              id="attendance-custom-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-invalid={isCustomInvalid ? 'true' : 'false'}
              className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
              data-testid="admin_attendance-custom-end-date"
            />
          </div>
          {isCustomInvalid ? (
            <p role="alert" className="min-h-11 flex items-center text-xs font-semibold text-danger-text">
              {t('attendance.admin_attendance_toolbar.customDateRangeError')}
            </p>
          ) : isCustomIncomplete ? (
            <p role="status" className="min-h-11 flex items-center text-xs text-secondary">
              {t('attendance.admin_attendance_toolbar.customDateIncomplete')}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
