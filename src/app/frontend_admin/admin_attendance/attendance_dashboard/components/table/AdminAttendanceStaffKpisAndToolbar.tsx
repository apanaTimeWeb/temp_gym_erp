"use client";
// RESPONSIBILITY: Renders interactive Staff Attendance KPI filter cards and toolbar filters.
// DATA FLOW: counts/filter props → AdminAttendanceStaffKpisAndToolbar → filter/modal callbacks.

import { PlusCircle, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  STAFF_FILTER_ROLE_OPTIONS,
  STAFF_FILTER_STATUS_OPTIONS,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import type {
  StaffAttendanceRoleFilter,
  StaffAttendanceStatusFilter,
  StaffAttendanceSummaryCounts,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

interface StaffKpisAndToolbarProps {
  counts: StaffAttendanceSummaryCounts;
  branchNames: string[];
  branchPending?: boolean;
  branchError?: boolean;
  onRetryBranches?: () => void;
  search: string;
  onSearchChange: (val: string) => void;
  roleFilter: StaffAttendanceRoleFilter;
  onRoleFilterChange: (val: StaffAttendanceRoleFilter) => void;
  branchFilter: string;
  onBranchFilterChange: (val: string) => void;
  statusFilter: StaffAttendanceStatusFilter;
  onStatusFilterChange: (val: StaffAttendanceStatusFilter) => void;
  onOpenNewModal: () => void;
}

/**
 * @description Renders interactive Staff KPI filter cards and responsive search/select filter bar.
 */
export default function AdminAttendanceStaffKpisAndToolbar({
  counts,
  branchNames,
  branchPending,
  branchError,
  onRetryBranches,
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  branchFilter,
  onBranchFilterChange,
  statusFilter,
  onStatusFilterChange,
  onOpenNewModal,
}: StaffKpisAndToolbarProps) {
  const t = useTranslations();

  const kpiCards: Array<{
    id: StaffAttendanceStatusFilter;
    title: string;
    valueText: string;
    cardStyle: string;
    labelStyle: string;
    valueStyle: string;
  }> = [
    { id: 'all', title: t('attendance.staff.kpis.total'), valueText: t('attendance.staff.kpis.staffCount', { count: counts.total }), cardStyle: 'border-border bg-surface-highlight', labelStyle: 'text-secondary', valueStyle: 'text-text-primary' },
    { id: 'present', title: t('attendance.staff.kpis.present'), valueText: t('attendance.staff.kpis.onDutyCount', { count: counts.present }), cardStyle: 'border-success bg-success-bg', labelStyle: 'text-success-text', valueStyle: 'text-success-text' },
    { id: 'late', title: t('attendance.staff.kpis.late'), valueText: t('attendance.staff.kpis.flaggedCount', { count: counts.late }), cardStyle: 'border-warning bg-warning-bg', labelStyle: 'text-warning-text', valueStyle: 'text-warning-text' },
    { id: 'on-leave', title: t('attendance.staff.kpis.onLeave'), valueText: t('attendance.staff.kpis.staffCount', { count: counts.onLeave }), cardStyle: 'border-border bg-surface-highlight', labelStyle: 'text-secondary', valueStyle: 'text-text-primary' },
  ];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((kpi) => {
          const isActive = statusFilter === kpi.id;
          return (
            <button
              key={kpi.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onStatusFilterChange(isActive && kpi.id !== 'all' ? 'all' : kpi.id)}
              className={`min-h-11 text-start rounded-xl border p-3 motion-safe:transition-all motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${kpi.cardStyle} ${isActive ? 'ring-2 ring-focus-ring border-primary' : ''}`}
            >
              <div className={`text-xs font-semibold ${kpi.labelStyle}`}>{kpi.title}</div>
              <div className={`text-lg font-bold mt-0.5 tabular-nums ${kpi.valueStyle}`}>{kpi.valueText}</div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-surface-highlight p-3 rounded-xl border border-border">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-48">
            <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('attendance.staff.filters.searchPlaceholder')}
              aria-label={t('attendance.staff.filters.searchAria')}
              className="w-full min-h-11 rounded-xl border border-border-input bg-input ps-9 pe-3 text-xs text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value as StaffAttendanceRoleFilter)}
            className="min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={t('attendance.staff.filters.roleAria')}
          >
            {STAFF_FILTER_ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>

          {branchPending ? (
            <p role="status" className="min-h-11 flex items-center text-xs text-secondary px-2">
              {t('AdminAttendanceError.loadingBranches')}
            </p>
          ) : branchError ? (
            <div role="alert" className="flex min-h-11 items-center gap-2 text-xs text-danger-text px-2">
              <span>{t('AdminAttendanceError.branchesFailed')}</span>
              {onRetryBranches ? (
                <button
                  type="button"
                  onClick={onRetryBranches}
                  className="min-h-11 underline font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                >
                  {t('AdminAttendanceError.retry')}
                </button>
              ) : null}
            </div>
          ) : (
            <select
              value={branchFilter}
              onChange={(e) => onBranchFilterChange(e.target.value)}
              className="min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={t('attendance.staff.filters.branchAria')}
            >
              <option value="all">{t('attendance.AdminAuditRepair.allBranches')}</option>
              {branchNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as StaffAttendanceStatusFilter)}
            className="min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={t('attendance.staff.filters.statusAria')}
          >
            {STAFF_FILTER_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenNewModal}
          data-testid="admin_attendance_dashboard-staff-mark-button"
          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-11 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs shadow-card motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shrink-0"
        >
          <PlusCircle size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('attendance.staff.actions.markManual')}</span>
        </button>
      </div>
    </>
  );
}
