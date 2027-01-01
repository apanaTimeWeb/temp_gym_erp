"use client";
// RESPONSIBILITY: Desktop table view and mobile card-stack body for leave requests with sortable headers and quick actions.
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import TrainerScheduleEmptyState from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsScheduleEmptyState';
import { TrainerOperationsLeaveRequestsLeaveMobileCard } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsLeaveMobileCard';
import { TrainerScheduleFormatDate } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleFormatDate';
import type { TrainerScheduleLeaveRequest } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/types/TrainerOperationsLeaveRequestsScheduleTypes';

export interface TrainerOperationsLeaveRequestsLeaveTableBodyProps {
  leaveRequestsCount: number;
  filteredCount: number;
  paginatedLeaves: TrainerScheduleLeaveRequest[];
  sortField: 'startDate' | 'days' | 'status';
  sortDir: 'asc' | 'desc';
  onToggleSort: (field: 'startDate' | 'days' | 'status') => void;
  onQuickView: (leave: TrainerScheduleLeaveRequest) => void;
  onWithdrawLeave?: (id: string) => void | Promise<void>;
  withdrawing?: boolean;
  getStatusLabel: (status: string) => string;
  getStatusBadgeClass: (status: string) => string;
  getLeaveTypeLabel: (type: string) => string;
  calculateDays: (start: string, end: string) => number;
}

const TABLE_COLUMN_COUNT = 6;

export function TrainerOperationsLeaveRequestsLeaveTableBody({
  leaveRequestsCount,
  filteredCount,
  paginatedLeaves,
  sortField,
  sortDir,
  onToggleSort,
  onQuickView,
  onWithdrawLeave,
  withdrawing,
  getStatusLabel,
  getStatusBadgeClass,
  getLeaveTypeLabel,
  calculateDays,
}: TrainerOperationsLeaveRequestsLeaveTableBodyProps) {
  const t = useTranslations('TRAINER_SCHEDULE');
  const locale = useLocale();

  const renderSortIcon = (field: 'startDate' | 'days' | 'status') => {
    if (sortField !== field) return <ArrowUpDown size={14} className="opacity-50" aria-hidden="true" />;
    return sortDir === 'asc'
      ? <ArrowUp size={14} className="text-primary-text" aria-hidden="true" />
      : <ArrowDown size={14} className="text-primary-text" aria-hidden="true" />;
  };

  return (
    <>
      <div className="hidden md:block max-h-160 overflow-y-auto overflow-x-hidden">
        <table className="w-full text-start border-collapse">
          <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
            <tr className="bg-header" data-testid="trainer_schedule-TrainerScheduleLeaveRequests-row-1">
              <th scope="col" className="text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-3 py-3 whitespace-nowrap">{t('TEXT_ID')}</th>
              <th scope="col" className="text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-3 py-3 whitespace-nowrap">{t('TEXT_LEAVE_TYPE_LABEL')}</th>
              <th scope="col" className="text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-3 py-3 whitespace-nowrap">
                <button type="button" onClick={() => onToggleSort('startDate')} className="inline-flex items-center gap-1 hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1">
                  <span>{t('TEXT_DATE_RANGE')}</span>
                  {renderSortIcon('startDate')}
                </button>
              </th>
              <th scope="col" className="text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-3 py-3 whitespace-nowrap">
                <button type="button" onClick={() => onToggleSort('days')} className="inline-flex items-center gap-1 hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1">
                  <span>{t('TEXT_DAYS')}</span>
                  {renderSortIcon('days')}
                </button>
              </th>
              <th scope="col" className="text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-3 py-3 whitespace-nowrap">
                <button type="button" onClick={() => onToggleSort('status')} className="inline-flex items-center gap-1 hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1">
                  <span>{t('TEXT_STATUS')}</span>
                  {renderSortIcon('status')}
                </button>
              </th>
              <th scope="col" className="text-center text-xs font-bold text-text-secondary uppercase tracking-wider px-3 py-3 whitespace-nowrap">{t('TEXT_ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredCount === 0 ? (
              <tr data-testid="trainer_schedule-TrainerScheduleLeaveRequests-row-2">
                <td colSpan={TABLE_COLUMN_COUNT} className="p-0 border-b-0">
                  {leaveRequestsCount === 0 ? (
                    <TrainerScheduleEmptyState />
                  ) : (
                    <div className="p-8 text-center space-y-2">
                      <p className="text-sm text-text-secondary">{t('TEXT_NO_MATCHING_LEAVES')}</p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              paginatedLeaves.map((leave) => {
                const statusBadgeClass = getStatusBadgeClass(leave.status);
                const daysCount = calculateDays(leave.startDate, leave.endDate);
                return (
                  <tr
                    key={leave.id}
                    data-testid={`trainer_schedule-schedule-leave-request-row-${leave.id}`}
                    className="hover:bg-surface-hover motion-safe:transition-colors group"
                  >
                    <td className="px-3 py-3.5 text-xs font-bold text-text-primary whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-text-primary text-sm font-mono" title={leave.id}>#{leave.id.slice(0, 8).toUpperCase()}</span>
                        <CopyButton value={leave.id} />
                      </div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-input text-text-primary border border-border">
                        {getLeaveTypeLabel(leave.leaveType)}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-sm font-semibold text-text-primary whitespace-nowrap">
                      {TrainerScheduleFormatDate(leave.startDate, locale)} <span className="text-text-secondary font-normal mx-1">{t('TEXT_TO')}</span> {TrainerScheduleFormatDate(leave.endDate, locale)}
                    </td>
                    <td className="px-3 py-3.5 text-sm text-text-secondary whitespace-nowrap tabular-nums">
                      {daysCount} {daysCount === 1 ? t('TEXT_DAY') : t('TEXT_DAYS')}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${statusBadgeClass}`} data-testid={`trainer_schedule-leave-requests-status-state-${leave.id}`}>
                        {getStatusLabel(leave.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onQuickView(leave)}
                          aria-label={t('TEXT_LR_VIEW_REQUEST_ARIA', { id: leave.id })}
                          title={t('TEXT_LR_VIEW_DETAILS')}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl border border-border bg-info-bg text-info-text hover:bg-info hover:text-on-info motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                          data-testid={`trainer_schedule-leave-view-${leave.id}`}
                        >
                          <Eye size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        {onWithdrawLeave && leave.status.toUpperCase() === 'PENDING' && (
                          <button
                            type="button"
                            disabled={withdrawing}
                            onClick={() => void onWithdrawLeave(leave.id)}
                            aria-label={t('TEXT_LR_WITHDRAW_REQUEST_ARIA', { id: leave.id })}
                            title={t('TEXT_LR_WITHDRAW_PENDING_TITLE')}
                            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl border border-border bg-danger-bg text-danger-text hover:bg-danger hover:text-on-danger disabled:opacity-50 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                            data-testid={`trainer_schedule-leave-withdraw-${leave.id}`}
                          >
                            <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="md:hidden space-y-3 p-3">
        {filteredCount === 0 ? (
          leaveRequestsCount === 0 ? <TrainerScheduleEmptyState /> : (
            <div className="p-6 text-center text-text-secondary text-xs">{t('TEXT_NO_MATCHING_LEAVES')}</div>
          )
        ) : (
          paginatedLeaves.map((leave) => {
            const statusBadgeClass = getStatusBadgeClass(leave.status);
            const daysCount = calculateDays(leave.startDate, leave.endDate);
            return (
              <div key={leave.id} className="space-y-2">
                <TrainerOperationsLeaveRequestsLeaveMobileCard
                  leave={leave}
                  statusBadgeClass={statusBadgeClass}
                  statusLabel={getStatusLabel(leave.status)}
                  leaveTypeLabel={getLeaveTypeLabel(leave.leaveType)}
                  daysCount={daysCount}
                />
                <div className="flex justify-end gap-2">
                  {onWithdrawLeave && leave.status.toUpperCase() === 'PENDING' && (
                    <button
                      type="button"
                      disabled={withdrawing}
                      onClick={() => void onWithdrawLeave(leave.id)}
                      className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-danger-bg text-danger-text px-3 text-xs font-semibold disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <Trash2 size={16} strokeWidth={2} aria-hidden="true" /> {t('TEXT_LR_WITHDRAW')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onQuickView(leave)}
                    className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-info-bg text-info-text px-3 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Eye size={16} strokeWidth={2} aria-hidden="true" /> {t('TEXT_LR_VIEW_FULL_DETAILS')}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
