"use client";

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronLeft, ChevronRight, Clock, Eye } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import CopyButton from '@/components/ui/CopyButton';
import TrainerOperationsTrainerAttendanceQuickViewModal from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceQuickViewModal';
import {
  TrainerAttendanceFormatDate,
  TrainerAttendanceFormatTime,
} from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceAttendanceDisplayFormatters';
import type { TrainerAttendanceRecord } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceTypes';

export interface TrainerOperationsTrainerAttendanceQuarterlyRecordsTableProps {
  rangeRecords: TrainerAttendanceRecord[];
  startDate: string;
  endDate: string;
}

export function TrainerOperationsTrainerAttendanceQuarterlyRecordsTable({
  rangeRecords,
  startDate,
  endDate,
}: TrainerOperationsTrainerAttendanceQuarterlyRecordsTableProps) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const locale = useLocale();
  const [quickViewRecord, setQuickViewRecord] = useState<TrainerAttendanceRecord | null>(null);
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const TABLE_COLUMN_COUNT = 6;

  const sortedRecords = useMemo(() => {
    return [...rangeRecords].sort((a, b) => {
      const cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [rangeRecords, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = sortedRecords.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);

  return (
    <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
      <div className="p-4 border-b border-border bg-surface-highlight flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="font-bold text-sm text-text-primary flex items-center gap-2">
          <span className="p-1.5 rounded-lg border border-border bg-info-bg text-info-text shrink-0">
            <Clock size={16} strokeWidth={2} aria-hidden="true" />
          </span>
          <span>
            {t('TEXT_TA_QUARTER_LOG_TITLE', { start: startDate, end: endDate })}
          </span>
        </h3>
        <span className="self-start sm:self-auto text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-border shrink-0">
          {t('TEXT_TA_LOGGED_ENTRIES', { count: rangeRecords.length })}
        </span>
      </div>
      <div className="hidden md:block max-h-160 overflow-y-auto overflow-x-hidden">
        <table className="w-full text-xs sm:text-sm text-start border-collapse">
          <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
            <tr className="bg-header text-text-secondary uppercase text-xs font-bold tracking-wider">
              <th className="p-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => {
                    setSortDirection((d) => (d === 'desc' ? 'asc' : 'desc'));
                    setCurrentPage(1);
                  }}
                  className="min-h-11 inline-flex items-center gap-1 hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                >
                  <span>{t('TEXT_DATE')}</span>
                  {sortDirection === 'asc' ? <ArrowUp size={16} strokeWidth={2} className="text-primary-text" aria-hidden="true" /> : <ArrowDown size={16} strokeWidth={2} className="text-primary-text" aria-hidden="true" />}
                </button>
              </th>
              <th className="p-3 whitespace-nowrap">{t('TEXT_TA_COL_STATUS')}</th>
              <th className="p-3 whitespace-nowrap">{t('TEXT_CHECK_IN_TIME')}</th>
              <th className="p-3 whitespace-nowrap">{t('TEXT_CHECK_OUT_TIME')}</th>
              <th className="p-3 whitespace-nowrap">{t('TEXT_TA_DURATION')}</th>
              <th className="p-3 whitespace-nowrap">{t('TEXT_ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedRecords.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT} className="p-8 text-center text-text-secondary">
                  {t('TEXT_TA_EMPTY_QUARTER')}
                </td>
              </tr>
            ) : (
              paginatedRecords.map((r) => (
                <tr key={r.id || `${r.date}-${r.checkIn ?? ''}`} className="hover:bg-surface-hover motion-safe:transition-colors group">
                  <td className="p-3 font-bold text-text-primary whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-text-primary text-sm">{TrainerAttendanceFormatDate(r.date, locale)}</span>
                      <CopyButton value={r.date} />
                    </div>
                    <div className="text-xs text-text-secondary font-mono flex items-center gap-1.5 mt-0.5">
                      <span>#{String(r.id || r.date).slice(-6)}</span>
                    </div>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-success">
                      <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" /> {r.checkIn ? t('TEXT_TA_PRESENT_BADGE') : t('TEXT_TA_LOGGED_BADGE')}
                    </span>
                  </td>
                  <td className="p-3 font-semibold text-text-primary whitespace-nowrap">{TrainerAttendanceFormatTime(r.checkIn, locale)}</td>
                  <td className="p-3 text-text-secondary whitespace-nowrap">{TrainerAttendanceFormatTime(r.checkOut, locale)}</td>
                  <td className="p-3 text-text-primary font-medium whitespace-nowrap">
                    {r.durationMinutes ? `${Math.floor(r.durationMinutes / 60)}h ${r.durationMinutes % 60}m` : '—'}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setQuickViewRecord(r)}
                      className="min-w-11 min-h-11 inline-flex items-center justify-center p-1.5 rounded-xl border border-border bg-info-bg text-info-text hover:opacity-90 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                      aria-label={t('TEXT_TA_VIEW_DETAILS_FOR', { name: r.date })}
                      title={t('TEXT_TA_VIEW_FULL_DETAILS')}
                    >
                      <Eye size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="md:hidden p-3 space-y-3">
        {sortedRecords.length === 0 ? (
          <p className="p-6 text-center text-sm text-text-secondary">
            {t('TEXT_TA_EMPTY_QUARTER')}
          </p>
        ) : (
          paginatedRecords.map((r) => (
            <article key={`mobile-${r.id || `${r.date}-${r.checkIn ?? ''}`}`} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-text-primary text-sm">{TrainerAttendanceFormatDate(r.date, locale)}</span>
                  <CopyButton value={r.date} />
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-success shrink-0">
                  <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" /> {r.checkIn ? t('TEXT_TA_PRESENT_BADGE') : t('TEXT_TA_LOGGED_BADGE')}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-2">
                <div><dt className="text-text-secondary uppercase text-xs">{t('TEXT_CHECK_IN_TIME')}</dt><dd className="font-semibold text-text-primary">{TrainerAttendanceFormatTime(r.checkIn, locale)}</dd></div>
                <div><dt className="text-text-secondary uppercase text-xs">{t('TEXT_CHECK_OUT_TIME')}</dt><dd className="text-text-secondary">{TrainerAttendanceFormatTime(r.checkOut, locale)}</dd></div>
                <div><dt className="text-text-secondary uppercase text-xs">{t('TEXT_TA_DURATION')}</dt><dd className="font-medium text-text-primary">{r.durationMinutes ? `${Math.floor(r.durationMinutes / 60)}h ${r.durationMinutes % 60}m` : '—'}</dd></div>
                <div className="flex items-end justify-end"><button type="button" onClick={() => setQuickViewRecord(r)} className="min-h-11 inline-flex items-center gap-1 rounded-xl border border-border bg-info-bg text-info-text font-semibold px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"><Eye size={16} strokeWidth={2} aria-hidden="true" />{t('TEXT_TA_VIEW')}</button></div>
              </dl>
            </article>
          ))
        )}
      </div>
      <div className="border-t border-border px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between bg-card text-xs text-text-secondary">
        <p>
          {t('TEXT_TA_SHOWING_ENTRIES', {
            from: sortedRecords.length === 0 ? 0 : (safePage - 1) * itemsPerPage + 1,
            to: Math.min(safePage * itemsPerPage, sortedRecords.length),
            total: sortedRecords.length,
          })}
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary disabled:opacity-40 hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ChevronLeft size={14} aria-hidden="true" /> {t('TEXT_TA_PREV')}
            </button>
            <span className="text-xs font-medium text-text-primary">{t('TEXT_TA_PAGE_OF', { page: safePage, total: totalPages })}</span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary disabled:opacity-40 hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('TEXT_TA_NEXT')} <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <TrainerOperationsTrainerAttendanceQuickViewModal
        record={quickViewRecord}
        onClose={() => setQuickViewRecord(null)}
      />
    </div>
  );
}

export const TrainerAttendanceQuarterlyRecordsTable = TrainerOperationsTrainerAttendanceQuarterlyRecordsTable;
export type TrainerAttendanceQuarterlyRecordsTableProps = TrainerOperationsTrainerAttendanceQuarterlyRecordsTableProps;
