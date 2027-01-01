"use client";
// RESPONSIBILITY: Renders the trainer's own monthly attendance calendar history and quarterly multi-month log.
// DATA FLOW: props (records from TrainerAttendanceMain) → display only

import { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ShieldCheck, UserCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import { buildTrainerAttendanceCalendarDays, buildTrainerAttendanceCalendarRecordMap, getTrainerAttendanceCalendarSummary } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceAttendanceCalendarUtils';
import type { TrainerAttendanceMyAttendanceCalendarProps } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceMyAttendanceCalendarTypes';
import { TrainerOperationsTrainerAttendanceCalendarMonthGrid } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceCalendarMonthGrid';
import { TrainerOperationsTrainerAttendanceQuarterlyRecordsTable } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceQuarterlyRecordsTable';

export default function TrainerAttendanceMyAttendanceCalendar({ records }: TrainerAttendanceMyAttendanceCalendarProps) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const locale = useLocale();
  const dateFnsLocale = locale === 'hi' ? hi : enUS;
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => format(new Date(2023, 0, index + 1), 'EEE', { locale: dateFnsLocale })), [dateFnsLocale]);
  const { user } = usePermissions();
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';

  const [manualSelection, setManualSelection] = useState<{ range: string; date: Date } | null>(null);
  const baseRangeDate = useMemo(() => {
    const d = new Date();
    return range === 'last_month' ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : d;
  }, [range]);
  const currentDate = manualSelection?.range === range ? manualSelection.date : baseRangeDate;
  const setCurrentDate = (nextDate: Date) => setManualSelection({ range, date: nextDate });

  const [quarterViewTab, setQuarterViewTab] = useState<'calendar' | 'all_records'>('calendar');

  const isThreeMonthsRange = range === 'last_3_months';
  const threeMonthsList = useMemo(() => {
    const base = new Date();
    return [
      new Date(base.getFullYear(), base.getMonth() - 2, 1),
      new Date(base.getFullYear(), base.getMonth() - 1, 1),
      new Date(base.getFullYear(), base.getMonth(), 1),
    ];
  }, []);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = format(currentDate, 'MMMM', { locale: dateFnsLocale });
  const firstDayIndex = new Date(year, month, 1).getDay();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const recordMap = buildTrainerAttendanceCalendarRecordMap(records, year, month);
  const daysArray = buildTrainerAttendanceCalendarDays({ year, month, currentDate, today, daysInMonth, recordMap });
  const { presentDays, absentDays, weeklyOffDays, attPct } = getTrainerAttendanceCalendarSummary(daysArray);

  // Filter records within the 3-month or custom date range
  const rangeRecords = useMemo(() => {
    if (!startDate && !endDate) return records;
    return records.filter((r) => {
      if (!r.date) return false;
      if (startDate && r.date < startDate) return false;
      if (endDate && r.date > endDate) return false;
      return true;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [records, startDate, endDate]);

  return (
    <div className="p-6 space-y-6">
      {/* 3-Month Quarter Selector if range=last_3_months */}
      {isThreeMonthsRange && (
        <div className="bg-primary-subtle border border-border rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary text-on-primary">
                  {t('TEXT_TA_QUARTERLY_BADGE')}
                </span>
                <span className="text-xs font-semibold text-text-primary">
                  {threeMonthsList[0] ? format(threeMonthsList[0], 'MMM yyyy', { locale: dateFnsLocale }) : ''} – {threeMonthsList[2] ? format(threeMonthsList[2], 'MMM yyyy', { locale: dateFnsLocale }) : ''}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-1">
                {t('TEXT_TA_QUARTERLY_DESC', { count: rangeRecords.length, start: startDate || '—', end: endDate || '—' })}
              </p>
            </div>

            {/* Toggle: Calendar Month Grid vs All 3-Month Records List */}
            <div className="flex items-center gap-1 bg-input p-1 rounded-xl border border-border">
              <button
                type="button"
                onClick={() => setQuarterViewTab('calendar')}
                className={`min-h-11 px-3 py-1 rounded-lg text-xs font-bold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                  quarterViewTab === 'calendar' ? 'bg-card text-primary-text shadow-sm' : 'text-text-secondary hover:text-primary-text'
                }`}
              >
                {t('TEXT_TA_MONTH_GRID')}
              </button>
              <button
                type="button"
                onClick={() => setQuarterViewTab('all_records')}
                className={`min-h-11 px-3 py-1 rounded-lg text-xs font-bold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                  quarterViewTab === 'all_records' ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-primary-text'
                }`}
              >
                {t('TEXT_TA_ALL_QUARTER_RECORDS', { count: rangeRecords.length })}
              </button>
            </div>
          </div>

          {/* 3 Month Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {threeMonthsList.map((mDate) => {
              const isSelected = mDate.getMonth() === month && mDate.getFullYear() === year;
              return (
                <button
                  key={mDate.toISOString()}
                  type="button"
                  onClick={() => {
                    setCurrentDate(mDate);
                    setQuarterViewTab('calendar');
                  }}
                  className={`min-h-11 p-3 rounded-xl text-start border motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    isSelected
                      ? 'bg-card border-primary ring-2 ring-focus-ring shadow-sm'
                      : 'bg-card border-border hover:border-primary'
                  }`}
                >
                  <p className="text-xs font-bold text-text-primary">{format(mDate, 'MMMM yyyy', { locale: dateFnsLocale })}</p>
                  <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_TA_CLICK_MONTH')}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* If All 3-Month Records view is selected, render the full multi-month table */}
      {isThreeMonthsRange && quarterViewTab === 'all_records' ? (
        <TrainerOperationsTrainerAttendanceQuarterlyRecordsTable
          rangeRecords={rangeRecords}
          startDate={startDate}
          endDate={endDate}
        />
      ) : (
        <>
          {/* Calendar Header with Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-text-primary flex items-center gap-2">
                  <CalendarIcon size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" /> {monthName} {year} {t("TEXT_HISTORY")}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border flex items-center gap-1" data-testid="trainer_attendance-attendance-my_attendance_calendar_status_my_record">
                  <UserCheck size={16} strokeWidth={2} aria-hidden="true" /> {user?.name || t('TEXT_MY_RECORD')}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-input text-text-secondary border border-border flex items-center gap-1">
                  <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" /> {t("TEXT_VIEW_ONLY")}
                </span>
              </div>
              <p className="text-sm text-text-secondary mt-0.5">
                {t("TEXT_TRAINER_MONTHLY_BIOMETRIC_ATTENDANCE_LOG_B8F726BF")}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentDate(new Date())}
                className="min-h-11 px-3 py-1.5 text-xs font-semibold bg-input text-primary-text border border-border rounded-lg hover:bg-primary-subtle motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid="trainer_attendance-trainerattendancemyattendancecalendar-button_1"
              >
                {t("TEXT_CURRENT_MONTH")}
              </button>
              <div className="flex items-center bg-input border border-border rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
                  aria-label={t("TEXT_PREVIOUS_MONTH")}
                  className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 hover:bg-card text-text-secondary hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  data-testid="trainer_attendance-trainerattendancemyattendancecalendar-button_2"
                >
                  <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                </button>
                <span className="px-3 text-xs font-bold text-text-primary select-none">
                  {monthName} {year}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
                  aria-label={t("TEXT_NEXT_MONTH")}
                  className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 hover:bg-card text-text-secondary hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  data-testid="trainer_attendance-trainerattendancemyattendancecalendar-button_3"
                >
                  <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Monthly Summary Statistics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-xl p-4 shadow-card">
              <p className="text-xs font-medium text-text-secondary">{t("TEXT_PRESENT_ON_DUTY")}</p>
              <p className="text-2xl font-bold text-success-text mt-1 flex items-center gap-2">
                {presentDays} <span className="text-xs text-text-secondary font-normal">{t("TEXT_DAYS")}</span>
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 shadow-card">
              <p className="text-xs font-medium text-text-secondary">{t("TEXT_ABSENT")}</p>
              <p className="text-2xl font-bold text-danger-text mt-1 flex items-center gap-2">
                {absentDays} <span className="text-xs text-text-secondary font-normal">{t("TEXT_DAYS")}</span>
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 shadow-card">
              <p className="text-xs font-medium text-text-secondary">{t("TEXT_WEEKLY_OFF_REST")}</p>
              <p className="text-2xl font-bold text-warning-text mt-1 flex items-center gap-2">
                {weeklyOffDays} <span className="text-xs text-text-secondary font-normal">{t("TEXT_DAYS")}</span>
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 shadow-card">
              <p className="text-xs font-medium text-text-secondary">{t("TEXT_ATTENDANCE_RATE")}</p>
              <p className={`text-2xl font-bold mt-1 ${attPct >= 85 ? 'text-success-text' : 'text-danger-text'}`}>
                {attPct}%
              </p>
            </div>
          </div>

          {/* Monthly Calendar View */}
          <TrainerOperationsTrainerAttendanceCalendarMonthGrid
            weekDays={weekDays}
            firstDayIndex={firstDayIndex}
            daysArray={daysArray}
          />
        </>
      )}

      {/* Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-floating border border-border rounded-xl text-xs text-text-secondary">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="font-semibold text-text-primary">{t("TEXT_CALENDAR_STATUS")}</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-success text-on-success"></span> {t("TEXT_PRESENT_P")}</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-danger text-on-danger"></span> {t("TEXT_ABSENT_A")}</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-warning text-on-warning"></span> {t("TEXT_WEEKLY_OFF_SUNDAY")}</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-input"></span> {t("TEXT_FUTURE_DAY")}</span>
        </div>
        <p className="text-text-disabled">
          {t("TEXT_ATTENDANCE_IS_AUTOMATICALLY_MARKED_UPON__82FBA262")}
        </p>
      </div>
    </div>
  );
}
