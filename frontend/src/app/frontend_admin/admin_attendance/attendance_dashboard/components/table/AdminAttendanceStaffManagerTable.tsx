"use client";
// RESPONSIBILITY: Renders server-backed Staff & Manager daily attendance table, loading/error states, pagination, and modals.
// DATA FLOW: useAdminAttendanceDashboardStaffManager → table/KPIs/toolbar → RHF manual modal & double-confirm modal.

import { AlertCircle, Calendar, CheckCircle2, Edit3, RefreshCw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/AdminAttendanceDashboardPagination';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/AdminAttendanceDashboardTableSkeleton';
import AdminAttendanceStaffConfirmModal from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/modal/AdminAttendanceStaffConfirmModal';
import AdminAttendanceStaffManagerModal from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/modal/AdminAttendanceStaffManagerModal';
import AdminAttendanceStaffKpisAndToolbar from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/table/AdminAttendanceStaffKpisAndToolbar';
import { ADMIN_ATTENDANCE_DASHBOARD_ROUTES } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/config/admin_attendance_dashboard.url_config';
import {
  STAFF_ATTENDANCE_ITEMS_PER_PAGE,
  STAFF_ATTENDANCE_TABLE_HEADER_KEYS,
  STAFF_ROLE_LABEL_KEYS,
  STAFF_SHIFT_LABEL_KEYS,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import { useAdminAttendanceDashboardStaffManager } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardStaffManager';
import type { StaffAttendanceStatus } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';
import { CopyButton } from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

const TABLE_COLUMN_COUNT = STAFF_ATTENDANCE_TABLE_HEADER_KEYS.length;

const STATUS_BADGE_MAP: Record<StaffAttendanceStatus, { className: string; icon: typeof CheckCircle2; labelKey: string }> = {
  PRESENT: { className: 'bg-success-bg text-success-text border border-success', icon: CheckCircle2, labelKey: 'attendance.static.present' },
  LATE: { className: 'bg-warning-bg text-warning-text border border-warning', icon: AlertCircle, labelKey: 'attendance.static.late' },
  HALF_DAY: { className: 'bg-info-bg text-info-text border border-border', icon: Calendar, labelKey: 'attendance.staff.statuses.halfDay' },
  ON_LEAVE: { className: 'bg-surface-highlight text-secondary border border-border', icon: Calendar, labelKey: 'attendance.staff.statuses.onLeave' },
};

/**
 * @description Renders server-backed Staff & Manager daily attendance logs with interactive KPIs and modal mutations.
 */
export default function AdminAttendanceStaffManagerTable() {
  const t = useTranslations();
  const {
    records,
    counts,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    status,
    errorMessage,
    refetchStaff,
    staffOptions,
    staffOptionsPending,
    staffOptionsError,
    retryStaffOptions,
    branchNames,
    branchPending,
    branchError,
    retryBranches,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    branchFilter,
    setBranchFilter,
    statusFilter,
    setStatusFilter,
    isModalOpen,
    editingRecord,
    isSubmitting,
    serverError,
    feedbackBanner,
    dismissFeedbackBanner,
    pendingConfirm,
    handleOpenNewModal,
    handleOpenEditModal,
    handleCloseModal,
    handleFormSubmit,
    handleConfirmAdjustment,
    handleCancelAdjustment,
  } = useAdminAttendanceDashboardStaffManager();

  return (
    <div className="space-y-4">
      {feedbackBanner ? (
        <div role="status" aria-live="polite" className="flex items-center justify-between gap-3 p-3.5 bg-success-bg border border-success rounded-xl text-success-text text-xs sm:text-sm font-semibold shadow-card motion-safe:transition-opacity motion-safe:duration-fast">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 size={18} strokeWidth={2} className="shrink-0 text-success-text" aria-hidden="true" />
            <span className="truncate">{feedbackBanner}</span>
          </div>
          <button
            type="button"
            onClick={dismissFeedbackBanner}
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-success-text hover:opacity-80 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={t('attendance.staff.feedback.dismissAria')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <AdminAttendanceStaffKpisAndToolbar
        counts={counts}
        branchNames={branchNames}
        branchPending={branchPending}
        branchError={branchError}
        onRetryBranches={() => void retryBranches()}
        search={search}
        onSearchChange={setSearch}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
        branchFilter={branchFilter}
        onBranchFilterChange={setBranchFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onOpenNewModal={handleOpenNewModal}
      />

      {status === 'pending' && records.length === 0 ? (
        <AdminNavigationLayoutTableSkeleton rows={6} cols={TABLE_COLUMN_COUNT} />
      ) : status === 'error' && records.length === 0 ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-danger bg-danger-bg p-5">
          <p className="text-sm text-danger-text">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void refetchStaff()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-input bg-card px-3 text-sm font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('attendance.admin_attendance_main.text_9f5cd8a2e8')}</span>
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          <div className="max-h-96 overflow-x-auto overflow-y-auto">
            <table data-admin-responsive-table className="w-full text-start border-collapse text-xs sm:text-sm">
              <thead className="sticky top-0 z-10 bg-surface-zebra border-b border-border shadow-card">
                <tr className="border-b border-border bg-surface-highlight text-secondary">
                  {STAFF_ATTENDANCE_TABLE_HEADER_KEYS.map((headerKey, idx) => (
                    <th
                      key={headerKey}
                      scope="col"
                      className={`p-3.5 font-bold uppercase tracking-wider text-table-header whitespace-nowrap ${
                        idx === 0 ? 'sticky start-0 z-20 bg-surface-zebra border-e border-border' : idx === TABLE_COLUMN_COUNT - 1 ? 'text-end' : ''
                      }`}
                    >
                      {t(headerKey)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={TABLE_COLUMN_COUNT} className="p-8 text-center text-secondary">
                      {t('attendance.staff.empty')}
                    </td>
                  </tr>
                ) : (
                  records.map((record) => {
                    const badge = STATUS_BADGE_MAP[record.status];
                    const BadgeIcon = badge.icon;
                    return (
                      <tr key={record.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                        <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover border-e border-border p-3.5 font-semibold text-text-primary">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-full bg-primary-subtle text-primary-text font-bold flex items-center justify-center text-xs shrink-0">
                              {displayValue(record.name).charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Link href={ADMIN_ATTENDANCE_DASHBOARD_ROUTES.HR_STAFF_MANAGEMENT(record.name)} className="hover:underline hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded" title={t('attendance.staff.table.viewStaffTitle')}>
                                  {displayValue(record.name)}
                                </Link>
                                <CopyButton value={record.name} label={t('attendance.staff.table.copyStaffAria')} className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100" />
                              </div>
                              {record.adminNotes ? <p title={record.adminNotes} className="text-badge text-secondary font-normal italic truncate max-w-36">{record.adminNotes}</p> : null}
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-lg text-xs font-bold ${record.role === 'MANAGER' ? 'bg-primary text-on-primary' : 'bg-surface-highlight text-text-primary border border-border'}`}>
                            {t(STAFF_ROLE_LABEL_KEYS[record.role])}
                          </span>
                        </td>
                        <td className="p-3.5 text-secondary whitespace-nowrap">
                          <Link href={ADMIN_ATTENDANCE_DASHBOARD_ROUTES.GYMS_BRANCHES_DIRECTORY(record.branchName)} className="hover:underline hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded" title={t('attendance.table.viewBranchTitle')}>
                            {displayValue(record.branchName)}
                          </Link>
                        </td>
                        <td className="p-3.5 text-secondary text-xs whitespace-nowrap">{t(STAFF_SHIFT_LABEL_KEYS[record.shift])}</td>
                        <td className="p-3.5 font-medium text-text-primary whitespace-nowrap">{displayValue(record.checkInTime)}</td>
                        <td className="p-3.5 text-secondary whitespace-nowrap">{displayValue(record.checkOutTime)}</td>
                        <td className="p-3.5 text-text-primary font-medium whitespace-nowrap">{displayValue(record.duration)}</td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-badge font-bold ${badge.className}`}>
                            <BadgeIcon size={18} strokeWidth={2} aria-hidden="true" />
                            <span>{t(badge.labelKey)}</span>
                          </span>
                        </td>
                        <td className="p-3.5 text-end whitespace-nowrap">
                          <button type="button" onClick={() => handleOpenEditModal(record)} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-input bg-card hover:bg-surface-hover text-text-primary text-xs font-semibold shadow-card motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('attendance.staff.actions.adjustAria', { name: record.name })}>
                            <Edit3 size={18} strokeWidth={2} className="text-secondary" aria-hidden="true" />
                            <span>{t('attendance.staff.actions.adjustPunch')}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border">
            <AdminNavigationLayoutPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} totalItems={totalItems} itemsPerPage={STAFF_ATTENDANCE_ITEMS_PER_PAGE} />
          </div>
        </div>
      )}

      <AdminAttendanceStaffManagerModal
        isOpen={isModalOpen}
        editingRecord={editingRecord}
        staffOptions={staffOptions}
        staffOptionsPending={staffOptionsPending}
        staffOptionsError={staffOptionsError}
        onRetryStaffOptions={() => void retryStaffOptions()}
        branches={branchNames}
        branchError={branchError}
        onRetryBranches={() => void retryBranches()}
        isSubmitting={isSubmitting}
        serverError={serverError}
        onClose={handleCloseModal}
        onSubmit={handleFormSubmit}
      />
      <AdminAttendanceStaffConfirmModal isOpen={Boolean(pendingConfirm)} staffName={pendingConfirm?.dto.name ?? ''} isSubmitting={isSubmitting} onConfirm={() => void handleConfirmAdjustment()} onCancel={handleCancelAdjustment} />
    </div>
  );
}
