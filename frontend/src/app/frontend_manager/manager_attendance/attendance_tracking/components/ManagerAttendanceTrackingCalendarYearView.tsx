// RESPONSIBILITY: Aggregates and renders live 12-month Attendance annual summary from backend queries with retry support.
'use client';
import { RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { useAttendanceYearHistoryQueries } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingQueries';
import type { Attendance, ManagerAttendanceTrackingPersonType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

interface ManagerAttendanceTrackingCalendarYearViewProps {
  userId: string;
  userType: ManagerAttendanceTrackingPersonType;
  year: number;
  onSelectMonth: (monthIndex: number) => void;
}

export default function ManagerAttendanceTrackingCalendarYearView({
  userId,
  userType,
  year,
  onSelectMonth,
}: ManagerAttendanceTrackingCalendarYearViewProps) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const locale = useLocale();
  const monthQueries = useAttendanceYearHistoryQueries(userId, userType, year, true);

  const isLoading = monthQueries.some((q) => q.isPending);
  const hasError = monthQueries.some((q) => q.isError);

  if (isLoading) {
    return (
      <div className="p-4 min-h-0 flex-1 overflow-y-auto space-y-2" role="status" aria-live="polite">
        <p className="text-xs text-text-secondary">{t('COPY_LOADING_YEAR_SUMMARY')}</p>
        {[1, 2, 3, 4].map((row) => (
          <div key={`year-skeleton-${row}`} className="h-11 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="p-6 flex flex-col items-center justify-center gap-3 text-center text-sm text-danger-text" role="alert">
        <p>{t('TEXT_GENERIC_ERROR')}</p>
        <button
          type="button"
          onClick={() => {
            monthQueries.forEach((query) => {
              if (query.isError) void query.refetch();
            });
          }}
          className="min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          {t('COPY_RETRY')}
        </button>
      </div>
    );
  }

  const now = new Date();
  const monthlySummaries = monthQueries.map((query, monthIndex) => {
    const records: Attendance[] = Array.isArray(query.data) ? query.data : [];
    const presentCount = records.filter((r) => {
      const normalized = (r.status ?? '').trim().toUpperCase();
      return normalized === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT || normalized === 'LATE' || (!normalized && Boolean(r.checkIn));
    }).length;
    const leaveCount = records.filter((r) => (r.status ?? '').trim().toUpperCase() === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE).length;
    const explicitAbsentCount = records.filter((r) => (r.status ?? '').trim().toUpperCase() === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT).length;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const isCurrentYear = year === now.getFullYear();
    const isPastMonth = year < now.getFullYear() || (isCurrentYear && monthIndex < now.getMonth());
    const elapsedDays = isPastMonth ? daysInMonth : (isCurrentYear && monthIndex === now.getMonth() ? now.getDate() : 0);
    const absentCount = explicitAbsentCount > 0 ? explicitAbsentCount : Math.max(0, elapsedDays - presentCount - leaveCount);
    const denominator = Math.max(1, presentCount + absentCount + leaveCount);
    const rate = Math.round((presentCount / denominator) * 100);
    const monthName = new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(year, monthIndex, 1));
    return { monthName, presentCount, absentCount, leaveCount, totalTracked: elapsedDays, rate };
  });

  const totalPresent = monthlySummaries.reduce((acc, m) => acc + m.presentCount, 0);
  const totalAbsent = monthlySummaries.reduce((acc, m) => acc + m.absentCount, 0);
  const totalDays = monthlySummaries.reduce((acc, m) => acc + m.totalTracked, 0);
  const overallRate = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
    totalDays > 0 ? (totalPresent / totalDays) * 100 : 0,
  );

  return (
    <div className="p-4 min-h-0 flex-1 overflow-y-auto space-y-4">
      <div className="rounded-xl border border-border bg-input p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-sm font-bold text-text-primary">{t('TEXT_ANNUAL_OVERVIEW', { year })}</span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success-bg text-success-text">
            {t('TEXT_ATTENDANCE_RATE', { rate: overallRate })}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs text-text-secondary font-medium">
          <div>{t('COPY_TOTAL_DAYS')} <span className="font-bold text-text-primary">{totalDays}</span></div>
          <div>{t('COPY_PRESENT_1')} <span className="font-bold text-success-text">{totalPresent}</span></div>
          <div>{t('COPY_ABSENT_1')} <span className="font-bold text-danger-text">{totalAbsent}</span></div>
        </div>
      </div>
      <div className="space-y-1.5">
        {monthlySummaries.map((row, idx) => (
          <div key={row.monthName} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-card hover:bg-primary-subtle text-xs motion-safe:transition-colors">
            <div className="min-w-20 font-semibold text-text-primary">{row.monthName} {year}</div>
            <div className="flex items-center gap-3 text-text-secondary">
              <span className="text-success-text font-bold">{row.presentCount} {t('COPY_PRESENT_SHORT')}</span>
              <span className="text-danger-text font-bold">{row.absentCount} {t('COPY_ABSENT_SHORT')}</span>
              <span className="text-primary-text font-bold">{row.rate}%</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectMonth(idx)}
              className="min-h-11 min-w-11 px-2 text-primary-text font-semibold hover:underline text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-md"
            >
              {t('COPY_VIEW_MONTH')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
