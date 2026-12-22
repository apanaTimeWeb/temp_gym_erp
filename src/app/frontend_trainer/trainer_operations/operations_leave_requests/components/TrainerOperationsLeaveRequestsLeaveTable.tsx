"use client";
// RESPONSIBILITY: Leave requests table container owning client filtering, sorting, CSV export, pagination, and quick-view orchestration.
import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { TrainerOperationsLeaveRequestsLeaveFilterBar } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsLeaveFilterBar';
import { TrainerOperationsLeaveRequestsLeaveTableBody } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsLeaveTableBody';
import TrainerOperationsLeaveRequestsQuickViewModal from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsQuickViewModal';
import { sanitizeLeaveRequestCsvCell } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsSafetyUtils';
import type { TrainerScheduleLeaveRequest } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/types/TrainerOperationsLeaveRequestsScheduleTypes';

export interface TrainerOperationsLeaveRequestsLeaveTableProps {
  leaveRequests: TrainerScheduleLeaveRequest[];
  openLeaveModal: () => void;
  onWithdrawLeave?: (id: string) => void | Promise<void>;
  withdrawing?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function TrainerOperationsLeaveRequestsLeaveTable({
  leaveRequests,
  openLeaveModal,
  onWithdrawLeave,
  withdrawing,
  onRefresh,
  isRefreshing,
}: TrainerOperationsLeaveRequestsLeaveTableProps) {
  const t = useTranslations('TRAINER_SCHEDULE');

  const [quickViewLeave, setQuickViewLeave] = useState<TrainerScheduleLeaveRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'startDate' | 'days' | 'status'>('startDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const calculateDays = (start: string, end: string) => {
    try {
      const s = new Date(start);
      const e = new Date(end);
      const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      return Math.max(1, diff);
    } catch {
      return 1;
    }
  };

  const getStatusLabel = (status: string) => {
    const upper = status.toUpperCase();
    if (upper === 'APPROVED') return t('TEXT_STATUS_APPROVED');
    if (upper === 'PENDING') return t('TEXT_STATUS_PENDING');
    if (upper === 'REJECTED') return t('TEXT_STATUS_REJECTED');
    return status;
  };

  const getStatusBadgeClass = (status: string) => {
    const upper = status.toUpperCase();
    if (upper === 'APPROVED') return 'bg-success-bg text-success-text border border-success';
    if (upper === 'PENDING') return 'bg-warning-bg text-warning-text border border-warning';
    return 'bg-danger-bg text-danger-text border border-danger';
  };

  const getLeaveTypeLabel = (type: string) => {
    if (type === 'Sick Leave') return t('TEXT_SICK_LEAVE');
    if (type === 'Casual Leave') return t('TEXT_CASUAL_LEAVE');
    if (type === 'Emergency') return t('TEXT_EMERGENCY_LEAVE');
    if (type === 'Personal') return t('TEXT_PERSONAL_LEAVE');
    if (type === 'Other') return t('TEXT_OTHER_LEAVE');
    return type;
  };

  const filteredLeaves = useMemo(() => {
    const matches = leaveRequests.filter((leave) => {
      if (statusFilter !== 'ALL' && leave.status.toUpperCase() !== statusFilter) return false;
      if (typeFilter !== 'ALL' && leave.leaveType !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesReason = leave.reason?.toLowerCase().includes(q);
        const matchesId = leave.id?.toLowerCase().includes(q);
        const matchesType = leave.leaveType?.toLowerCase().includes(q);
        if (!matchesReason && !matchesId && !matchesType) return false;
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'startDate') cmp = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
      else if (sortField === 'days') cmp = calculateDays(a.startDate, a.endDate) - calculateDays(b.startDate, b.endDate);
      else if (sortField === 'status') cmp = a.status.localeCompare(b.status);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [leaveRequests, statusFilter, typeFilter, searchQuery, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredLeaves.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLeaves = filteredLeaves.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);
  const toggleSort = (field: 'startDate' | 'days' | 'status') => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setCurrentPage(1);
  };

  const totalRequests = leaveRequests.length;
  const approvedCount = leaveRequests.filter((l) => l.status.toUpperCase() === 'APPROVED').length;
  const pendingCount = leaveRequests.filter((l) => l.status.toUpperCase() === 'PENDING').length;
  const rejectedCount = leaveRequests.filter((l) => l.status.toUpperCase() === 'REJECTED').length;
  const hasActiveFilters = statusFilter !== 'ALL' || typeFilter !== 'ALL' || searchQuery.trim() !== '';

  const handleExportCsv = () => {
    if (filteredLeaves.length === 0) return;
    const header = ['ID', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reason'];
    const csvRows = [
      header.map(sanitizeLeaveRequestCsvCell).join(','),
      ...filteredLeaves.map((leave) =>
        [
          leave.id,
          leave.leaveType,
          leave.startDate,
          leave.endDate,
          calculateDays(leave.startDate, leave.endDate),
          leave.status,
          leave.reason,
        ]
          .map(sanitizeLeaveRequestCsvCell)
          .join(','),
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trainer_leave_requests.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-header">
        <div>
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <Calendar size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
            {t('TEXT_TIME_OFF_REQUESTS')}
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_LEAVE_HISTORY_IS_DELIVERED_AS_PART_OF_TH_EA5A742B')}</p>
        </div>
        <button
          type="button"
          onClick={openLeaveModal}
          className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-on-primary text-sm font-bold rounded-xl hover:bg-primary-hover shadow-sm motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer_schedule-schedule-leave_requests_request_leave"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          {t('TEXT_REQUEST_LEAVE')}
        </button>
      </div>

      <TrainerOperationsLeaveRequestsLeaveFilterBar
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        totalRequests={totalRequests}
        approvedCount={approvedCount}
        pendingCount={pendingCount}
        rejectedCount={rejectedCount}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={() => {
          setStatusFilter('ALL');
          setTypeFilter('ALL');
          setSearchQuery('');
          setCurrentPage(1);
        }}
        onExportCsv={filteredLeaves.length > 0 ? handleExportCsv : undefined}
        onRefresh={onRefresh}
        isRefreshing={isRefreshing}
      />

      <TrainerOperationsLeaveRequestsLeaveTableBody
        leaveRequestsCount={leaveRequests.length}
        filteredCount={filteredLeaves.length}
        paginatedLeaves={paginatedLeaves}
        sortField={sortField}
        sortDir={sortDir}
        onToggleSort={toggleSort}
        onQuickView={setQuickViewLeave}
        onWithdrawLeave={onWithdrawLeave}
        withdrawing={withdrawing}
        getStatusLabel={getStatusLabel}
        getStatusBadgeClass={getStatusBadgeClass}
        getLeaveTypeLabel={getLeaveTypeLabel}
        calculateDays={calculateDays}
      />

      <div className="border-t border-border px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between bg-card text-xs text-text-secondary">
        <p className="tabular-nums">
          {t('TEXT_LR_SHOWING_PREFIX')}{' '}
          <span className="font-semibold text-text-primary">{filteredLeaves.length === 0 ? 0 : (safePage - 1) * itemsPerPage + 1}</span>–
          <span className="font-semibold text-text-primary">{Math.min(safePage * itemsPerPage, filteredLeaves.length)}</span>{' '}
          {t('TEXT_LR_SHOWING_OF')}{' '}
          <span className="font-semibold text-text-primary">{filteredLeaves.length}</span>{' '}
          {t('TEXT_LR_SHOWING_SUFFIX', { total: totalRequests })}
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary disabled:opacity-40 hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" /> {t('TEXT_LR_PREV')}
            </button>
            <span className="text-xs font-medium text-text-primary tabular-nums">{t('TEXT_LR_PAGE_OF', { page: safePage, total: totalPages })}</span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary disabled:opacity-40 hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('TEXT_LR_NEXT')} <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <TrainerOperationsLeaveRequestsQuickViewModal
        leave={quickViewLeave}
        onClose={() => setQuickViewLeave(null)}
        getStatusLabel={getStatusLabel}
        getStatusBadgeClass={getStatusBadgeClass}
        getLeaveTypeLabel={getLeaveTypeLabel}
        calculateDays={calculateDays}
      />
    </div>
  );
}

export const TrainerLeaveTable = TrainerOperationsLeaveRequestsLeaveTable;
export type TrainerLeaveTableProps = TrainerOperationsLeaveRequestsLeaveTableProps;
