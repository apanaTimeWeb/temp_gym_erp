// RESPONSIBILITY: Renders the monthly & annual Attendance calendar dialog using bg-overlay elevation, local focus trap, and accessible day labels.
'use client';
import { useEffect, useRef, useState } from 'react';

import { format } from 'date-fns';
import { X, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useManagerAttendanceTrackingLocalDialogFocusTrap } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLocalDialogFocusTrap';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalGetErrorMessage';
import ManagerAttendanceTrackingCalendarYearView from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingCalendarYearView';
import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { ManagerAttendanceTrackingFormatMonthYear as formatAttendanceMonthYear } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingFormatters';
import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';
import { useAttendanceHistoryQuery } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingQueries';

export default function ManagerAttendanceTrackingCalendar() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const locale = useLocale();

  const { calendarUser, setCalendarUser, showToast, range } = useManagerAttendanceTrackingLogic();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<'month' | 'year'>(range === 'this_year' ? 'year' : 'month');
  const [currentDate, setCurrentDate] = useState(() => new Date());

  useManagerAttendanceTrackingLocalDialogFocusTrap({
    dialogRef,
    isOpen: Boolean(calendarUser),
    onClose: () => setCalendarUser(null),
  });

  const monthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

  const { data: historyData, isPending: loading, isError, error, refetch } = useAttendanceHistoryQuery(
    calendarUser?.id || '',
    calendarUser?.type || 'MEMBER',
    monthStr,
  );

  const history = Array.isArray(historyData) ? historyData : [];

  // EFFECT: Surface query failures through the safe toast channel when the calendar dialog is open.
  useEffect(() => {
    if (isError && calendarUser) {
      showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error');
    }
  }, [isError, error, showToast, t, calendarUser]);

  if (!calendarUser) return null;

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const todayCivil = format(new Date(), 'yyyy-MM-dd');
  const getStatusForDay = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const record = history.find((r) => r.date === dateStr || r.date.startsWith(dateStr));
    if (record) {
      const normalized = (record.status ?? '').trim().toUpperCase();
      if (normalized === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE || normalized === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ON_LEAVE) {
        return MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE;
      }
      if (normalized === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT) {
        return MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT;
      }
      if (normalized === 'LATE') return 'LATE';
      return MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT;
    }
    return dateStr > todayCivil ? MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.NONE : MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT;
  };

  const getStatusLabel = (status: string) => {
    if (status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT) return t('COPY_PRESENT_3');
    if (status === 'LATE') return t('COPY_LATE');
    if (status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE) return t('COPY_LEAVE_1');
    if (status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT) return t('COPY_ABSENT_2');
    return t('COPY_NO_RECORD');
  };

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  let totalP = 0;
  let totalA = 0;
  let totalL = 0;
  days.forEach((day) => {
    const st = getStatusForDay(day);
    if (st === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT || st === 'LATE') totalP++;
    else if (st === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT) totalA++;
    else if (st === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE) totalL++;
  });

  const localizedUserType = calendarUser.type === 'MEMBER' ? t('COPY_MEMBER') : t('COPY_STAFF');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto motion-safe:animate-in motion-safe:fade-in motion-safe:duration-base">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-attendance-calendar-dialog-title"
        className="relative my-auto w-full max-w-md bg-overlay shadow-dialog flex flex-col max-h-dialog-desktop rounded-2xl border border-t-2 border-t-primary border-border overflow-hidden"
      >
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 p-4 sm:p-5 border-b border-border">
          <div>
            <h2 id="manager-attendance-calendar-dialog-title" className="text-lg font-semibold text-text-primary">
              {t('COPY_ATTENDANCE_HISTORY')}
            </h2>
            <p className="text-sm text-text-secondary">
              {calendarUser.name} ({localizedUserType})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-input p-1 rounded-lg text-xs">
              <button
                type="button"
                aria-pressed={viewMode === 'month'}
                onClick={() => setViewMode('month')}
                className={`min-h-11 px-2.5 py-1 rounded font-medium motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${viewMode === 'month' ? 'bg-card text-primary-text shadow-card font-semibold' : 'text-text-secondary hover:text-text-primary'}`}
              >
                {t('COPY_VIEW_MONTH_MODE')}
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'year'}
                onClick={() => setViewMode('year')}
                className={`min-h-11 px-2.5 py-1 rounded font-medium motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${viewMode === 'year' ? 'bg-card text-primary-text shadow-card font-semibold' : 'text-text-secondary hover:text-text-primary'}`}
              >
                {t('COPY_VIEW_YEAR_MODE')}
              </button>
            </div>
            <button
              data-testid="manager_attendance-attendance-calendar-button-close"
              type="button"
              aria-label={t('COPY_CLOSE_ATTENDANCE_CALENDAR')}
              onClick={() => setCalendarUser(null)}
              className="min-h-11 min-w-11 flex items-center justify-center p-2 rounded-md hover:bg-surface-hover text-text-secondary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        {viewMode === 'year' ? (
          <ManagerAttendanceTrackingCalendarYearView
            userId={calendarUser.id}
            userType={calendarUser.type}
            year={currentDate.getFullYear()}
            onSelectMonth={(monthIdx) => {
              setCurrentDate(new Date(currentDate.getFullYear(), monthIdx, 1));
              setViewMode('month');
            }}
          />
        ) : (
          <>
            <div className="shrink-0 p-4 pb-2 flex items-center justify-between">
              <button
                data-testid="manager_attendance-attendance-calendar-prev-month"
                type="button"
                aria-label={t('COPY_PREVIOUS_MONTH')}
                onClick={prevMonth}
                className="min-h-11 min-w-11 flex items-center justify-center p-2 rounded-md hover:bg-surface-hover border border-border motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
              >
                <ChevronLeft size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
              </button>
              <span className="text-xl font-bold text-text-primary">{formatAttendanceMonthYear(currentDate, locale)}</span>
              <button
                data-testid="manager_attendance-attendance-calendar-next-month"
                type="button"
                aria-label={t('COPY_NEXT_MONTH')}
                onClick={nextMonth}
                className="min-h-11 min-w-11 flex items-center justify-center p-2 rounded-md hover:bg-surface-hover border border-border motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
              >
                <ChevronRight size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>

            <div className="shrink-0 px-4 sm:px-5 pb-2 flex flex-wrap items-center gap-4 text-xs font-bold text-text-secondary">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-success" data-testid="manager_attendance-managerattendancecalendar-status-badge-1" aria-hidden="true" />
                {t('COPY_PRESENT_1')} {totalP}
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-danger" data-testid="manager_attendance-managerattendancecalendar-status-badge-2" aria-hidden="true" />
                {t('COPY_ABSENT_1')} {totalA}
              </div>
              {calendarUser.type === 'STAFF' && (
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
                  {t('COPY_LEAVE_2')} {totalL}
                </div>
              )}
            </div>

            <div className="p-4 min-h-0 flex-1 overflow-y-auto">
              {loading ? (
                <div role="status" aria-busy="true">
                  <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-xs font-bold text-text-secondary">
                    {[t('COPY_SUN'), t('COPY_MON'), t('COPY_TUE'), t('COPY_WED'), t('COPY_THU'), t('COPY_FRI'), t('COPY_SAT')].map((d) => <div key={d}>{d}</div>)}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5 motion-safe:animate-pulse">
                    {Array.from({ length: 35 }, (_, idx) => (
                      <div key={`skeleton-${idx + 1}`} className="aspect-square rounded-md bg-skeleton-base" />
                    ))}
                  </div>
                </div>
              ) : isError ? (
                <div className="flex flex-col items-center justify-center gap-3 py-8 text-center" role="alert">
                  <p className="text-sm text-danger-text">{ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
                  <button
                    type="button"
                    onClick={() => { void refetch(); }}
                    className="min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
                    {t('COPY_RETRY')}
                  </button>
                </div>
              ) : (
                <div>
                  <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-xs font-bold text-text-secondary">
                    {[t('COPY_SUN'), t('COPY_MON'), t('COPY_TUE'), t('COPY_WED'), t('COPY_THU'), t('COPY_FRI'), t('COPY_SAT')].map((d) => <div key={d}>{d}</div>)}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {blanks.map((b) => (
                      <div key={`blank-${b}`} className="aspect-square rounded-md bg-page" aria-hidden="true" />
                    ))}
                    {days.map((day) => {
                      const status = getStatusForDay(day);
                      const isPresent = status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT;
                      const isLate = status === 'LATE';
                      const isAbsent = status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ABSENT;
                      const isLeave = status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE;
                      const statusLabel = getStatusLabel(status);
                      return (
                        <div
                          key={day}
                          role="img"
                          aria-label={t('TEXT_DAY_STATUS', { day, status: statusLabel })}
                          title={t('TEXT_DAY_STATUS', { day, status: statusLabel })}
                          className={`aspect-square flex items-center justify-center rounded-md border-none text-xs font-bold motion-safe:transition-transform motion-safe:duration-base ease-in-out ${
                            isPresent ? 'bg-success text-on-success motion-safe:hover:scale-110' : ''
                          } ${isLate ? 'bg-warning-bg text-warning-text border border-warning motion-safe:hover:scale-110' : ''} ${
                            isAbsent ? 'bg-danger text-on-danger motion-safe:hover:scale-110' : ''
                          } ${isLeave ? 'bg-primary text-on-primary motion-safe:hover:scale-110' : ''
                          } ${status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.NONE ? 'bg-page border border-border text-text-secondary' : ''}`}
                        >
                          {day}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
