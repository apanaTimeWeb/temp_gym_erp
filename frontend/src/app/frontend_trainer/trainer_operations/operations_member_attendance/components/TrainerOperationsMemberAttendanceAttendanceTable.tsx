"use client";
// RESPONSIBILITY: Renders the Attendance table/card-stack with server-side sort/pagination and keyboard/touch-safe interaction.
/**
 * @description Renders attendance records with semantic table markup, sortable headers, row interactions, and mobile access to the same record data.
 * @dependencies Uses only attendance-owned data types, display helpers, and infrastructure primitives.
 * @edge-cases Handles nullable attendance fields, keyboard row interaction, empty records, and mobile action visibility without losing essential status data.
 */
import { useState } from 'react';
import { Clock, Eye, LogOut } from 'lucide-react';
import TrainerOperationsMemberAttendanceQuickViewModal from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceQuickViewModal';
import type { TrainerAttendanceRecord } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceTypes';

import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';
import TrainerAttendanceEmptyState from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceAttendanceEmptyState';

import TrainerAttendanceSortableHeader from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceAttendanceSortableHeader';

import { TRAINER_ATTENDANCE_RECORD_TYPE, TRAINER_ATTENDANCE_TABLE_HEADERS } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceConstants';

import { TrainerAttendanceFormatNumber } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceDisplayFormatters';

import { TrainerAttendanceFormatDate, TrainerAttendanceFormatTime } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceDisplayFormatters';

import { TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceTrainerInfrastructureConstants';

import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTrainerInfrastructureTooltip';

import TrainerInfrastructurePagination from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTrainerInfrastructurePagination';

import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTrainerInfrastructureSkeletonBlock';

import type { TrainerAttendanceSortField } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceInteractionTypes';

import type { TrainerAttendanceTableProps } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceTableProps';

// DATA FLOW: URL-backed Attendance filters → TanStack Query → TrainerAttendanceTable props → desktop table/mobile cards.














/**
 * @description Owns the attendance feature UI responsibility represented by TABLE_COLUMNS, keeping feature behavior, state, and data ownership inside the Trainer module.
 * @dependencies Uses only documented attendance module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
const SORT_FIELDS: readonly TrainerAttendanceSortField[] = ['name', 'type', 'date', 'checkIn', 'checkOut', 'durationMinutes', 'checkInMethod'];
/**
 * @description Owns the attendance feature UI responsibility represented by SKELETON_ROW_IDS, keeping feature behavior, state, and data ownership inside the Trainer module.
 * @dependencies Uses only documented attendance module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
const SKELETON_ROW_IDS = ['attendance-skeleton-1', 'attendance-skeleton-2', 'attendance-skeleton-3', 'attendance-skeleton-4', 'attendance-skeleton-5'] as const;

function getPersonName(record: TrainerAttendanceTableProps['records'][number]) {
  return record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER ? (record.member?.name ?? null) : (record.staff?.name ?? null);
}

/**
 * @description Renders the Attendance dataset in semantic desktop-table form and design-system mobile card-stack form.
 * @dependencies URL-backed filters/sort/page → TanStack Query → feature table props; feature-owned pagination and formatters.
 * @edge-case Preserves empty/loading states and keeps all essential identity, status, time and duration fields visible at every viewport.
 */
/**
 * @description Renders the attendance data table with module-owned status formatting, row actions, responsive behavior, and keyboard-accessible interactions.
 * @dependencies Uses only documented attendance module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves nullable-value fallbacks, keyboard access to row actions, and the documented mobile table strategy.
 */
export default function TrainerAttendanceTable({ records, totalRecords, isPending, search, filterDate, currentPage, sortBy, sortDirection, onPageChange, onSort, onCheckOut }: TrainerAttendanceTableProps) {
  const locale = useLocale();
  const t = useTranslations('TRAINER_ATTENDANCE');
  const [quickViewRecord, setQuickViewRecord] = useState<TrainerAttendanceRecord | null>(null);
  const totalPages = Math.max(1, Math.ceil(totalRecords / TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE));
  const hasFilter = Boolean(search.trim()) || filterDate !== 'ALL_TIME';
  const compactIndices = [0, 2, 3, 4, 5] as const;

  if (isPending) {
    return (
      <div className="p-5" aria-busy="true" aria-label={t('TEXT_LOADING_ATTENDANCE_RECORDS')} data-testid="trainer_attendance-attendance-table_loading_attendance_records">
        <div className="space-y-2 motion-safe:animate-pulse">
          {SKELETON_ROW_IDS.map((id) => <TrainerInfrastructureSkeletonBlock key={id} className="h-16 rounded-xl border border-border" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="hidden md:block max-h-160 overflow-y-auto overflow-x-hidden">
        <table className="w-full text-start border-collapse">
          <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
            <tr className="bg-header" data-testid="trainer_attendance-TrainerAttendanceTable-row-1">
              {compactIndices.map((idx) => {
                const headerKey = TRAINER_ATTENDANCE_TABLE_HEADERS[idx];
                const sortField = SORT_FIELDS[idx];
                if (!headerKey || !sortField) return null;
                return (
                  <TrainerAttendanceSortableHeader
                    key={headerKey}
                    label={t(`TEXT_COLUMN_${sortField.toUpperCase()}`)}
                    sortLabel={t('TEXT_SORT_BY', { label: t(`TEXT_COLUMN_${sortField.toUpperCase()}`) })}
                    field={sortField}
                    sortBy={sortBy}
                    sortDirection={sortDirection}
                    onSort={onSort}
                  />
                );
              })}
              <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
                {t('TEXT_ACTIONS')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {records.length === 0 ? (
              <tr data-testid="trainer_attendance-TrainerAttendanceTable-row-2"><td colSpan={compactIndices.length + 1} className="p-0"><TrainerAttendanceEmptyState isFiltered={hasFilter} /></td></tr>
            ) : records.map((record) => {
              const personName = getPersonName(record);
              const initial = personName?.charAt(0).toUpperCase() ?? '?';
              return (
                <tr
                  key={record.id}
                  data-testid={`trainer_attendance-attendance-table-row-${record.id}`}
                  className="hover:bg-surface-hover motion-safe:transition-colors group"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text font-bold text-sm shrink-0" aria-hidden="true">{initial}</div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TrainerInfrastructureTooltip content={String(displayValue(personName))}>
                            <div className="text-sm font-bold text-text-primary truncate max-w-44">{displayValue(personName)}</div>
                          </TrainerInfrastructureTooltip>
                          <CopyButton value={String(personName ?? '')} />
                        </div>
                        <div className="text-xs text-text-secondary font-mono flex items-center gap-1.5 mt-0.5 truncate">
                          <span>#{record.id.slice(-6)}</span>
                          <span>·</span>
                          <span>{record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER ? t('TEXT_MEMBER') : t('TEXT_STAFF')}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-sm text-text-secondary whitespace-nowrap">{TrainerAttendanceFormatDate(record.date, locale)}</td>
                  <td className="px-3 py-3 text-sm text-text-secondary whitespace-nowrap"><span className="flex items-center gap-1.5"><Clock size={16} strokeWidth={2} className="text-info-text" aria-hidden="true" />{TrainerAttendanceFormatTime(record.checkIn, locale)}</span></td>
                  <td className="px-3 py-3 text-sm text-text-secondary whitespace-nowrap">{TrainerAttendanceFormatTime(record.checkOut, locale)}</td>
                  <td className="px-3 py-3 text-sm text-text-secondary whitespace-nowrap">{record.durationMinutes == null ? '—' : `${TrainerAttendanceFormatNumber(record.durationMinutes, locale)} ${t('TEXT_MINUTES_SHORT')}`}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQuickViewRecord(record)}
                        className="min-w-11 min-h-11 inline-flex items-center justify-center p-1.5 rounded-xl border border-border bg-info-bg text-info-text hover:opacity-90 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                        aria-label={t('TEXT_MA_VIEW_DETAILS_FOR', { name: personName ?? record.id })}
                        title={t('TEXT_MA_VIEW_DETAILS')}
                        data-testid={`trainer_attendance-table-view-${record.id}`}
                      >
                        <Eye size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                      {!record.checkOut && onCheckOut && record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER && (
                        <button
                          type="button"
                          onClick={() => void onCheckOut(record.id)}
                          className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-warning-bg text-warning-text hover:opacity-90 border border-warning focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                          title={t('TEXT_CHECK_OUT')}
                        >
                          <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                          <span>{t('TEXT_CHECK_OUT')}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="md:hidden space-y-3 p-3">
        {records.length === 0 ? <TrainerAttendanceEmptyState isFiltered={hasFilter} /> : records.map((record) => {
          const personName = getPersonName(record);
          const initial = personName?.charAt(0).toUpperCase() ?? '?';
          return (
            <article key={record.id} className="bg-card rounded-xl border border-border p-4 shadow-card" data-testid={`trainer_attendance-table-card${record.id}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0"><div className="w-9 h-9 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text font-bold text-sm shrink-0" aria-hidden="true">{initial}</div><div className="min-w-0"><TrainerInfrastructureTooltip content={String(displayValue(personName))}><h3 className="text-sm font-semibold text-primary-text break-words">{displayValue(personName)}</h3></TrainerInfrastructureTooltip><p className="text-xs text-text-secondary">{record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER ? t('TEXT_MEMBER') : t('TEXT_STAFF')}{record.sessionType ? ` · ${record.sessionType}` : ''}</p></div></div>
                <span className={`shrink-0 inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER ? 'bg-info-bg text-info-text' : 'bg-success-bg text-success-text'}`} data-testid={`trainer_attendance-table-type-mobile-${record.id}`}>{record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER ? t('TEXT_MEMBER') : t('TEXT_STAFF')}</span>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_DATE')}</span><span className="text-text-primary">{TrainerAttendanceFormatDate(record.date, locale)}</span></p>
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_CHECK_IN_TIME')}</span><span className="text-text-primary">{TrainerAttendanceFormatTime(record.checkIn, locale)}</span></p>
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_CHECK_OUT_TIME')}</span><span className="text-text-primary">{TrainerAttendanceFormatTime(record.checkOut, locale)}</span></p>
                <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_DAYS')}</span><span className="text-text-primary">{record.durationMinutes == null ? '—' : `${TrainerAttendanceFormatNumber(record.durationMinutes, locale)} ${t('TEXT_MINUTES_SHORT')}`}</span></p>
              </div>
              <div className="mt-4 pt-3 border-t border-border flex items-center gap-2">
                <button type="button" onClick={() => setQuickViewRecord(record)} className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg text-info-text font-semibold px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"><Eye size={16} strokeWidth={2} aria-hidden="true" />{t('TEXT_MA_VIEW')}</button>
                {!record.checkOut && onCheckOut && record.type === TRAINER_ATTENDANCE_RECORD_TYPE.MEMBER && (
                  <button type="button" onClick={() => void onCheckOut(record.id)} className="min-h-11 flex-1 inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold rounded-xl bg-warning-bg text-warning-text hover:opacity-90 border border-warning focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
                    <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                    <span>{t('TEXT_CHECK_OUT')}</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <div className="border-t border-border mt-4 pt-4"><TrainerInfrastructurePagination currentPage={currentPage} totalPages={totalPages} totalItems={totalRecords} itemsPerPage={TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE} onPageChange={onPageChange} /></div>
      <TrainerOperationsMemberAttendanceQuickViewModal
        record={quickViewRecord}
        onClose={() => setQuickViewRecord(null)}
        onCheckOut={onCheckOut}
      />
    </div>
  );
}

