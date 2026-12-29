"use client";
// RESPONSIBILITY: Owns Reports range selection and date-only URL state for API queries and exports.
// DATA FLOW: feature data/state and user input → AdminAttendanceReportsDateFilterDropdown → URL query sync.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef } from 'react';
import AdminAttendanceReportsDateRangePicker from '@/app/frontend_admin/admin_attendance/attendance_reports/components/date_filter/AdminAttendanceReportsDateRangePicker';
import { AdminAttendanceReportsSearchableDropdown } from '@/app/frontend_admin/admin_attendance/attendance_reports/components/searchable_dropdown/AdminAttendanceReportsSearchableDropdown';
import { DATE_RANGE_OPTIONS } from '@/app/frontend_admin/admin_attendance/attendance_reports/constants/AdminAttendanceReportsConstants';
import type { ReportDateRange } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsTypes';
import {
  getAdminAttendanceReportsPresetDateRange,
  isValidAdminAttendanceReportsDateRange,
  isWithinAdminAttendanceReportsMaxSpan,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/utils/AdminAttendanceReportsDateRangeUtils';

const REPORT_DATE_RANGES: readonly ReportDateRange[] = DATE_RANGE_OPTIONS.map((option) => option.value);

/**
 * @description Coordinates preset/custom report date selection with race-safe URL query parameter updates.
 */
export function AdminAttendanceReportsDateFilterDropdown() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const rawRange = searchParams.get('range');
  const value: ReportDateRange = REPORT_DATE_RANGES.includes(rawRange as ReportDateRange)
    ? (rawRange as ReportDateRange)
    : 'this_month';
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';
  const observedQuery = searchParams.toString();
  const syncRef = useRef<{ observed: string; pending: string[] }>({ observed: observedQuery, pending: [] });

  // EFFECT: Reconcile pending local URL writes with browser navigation changes outside render.
  useEffect(() => {
    const sync = syncRef.current;
    if (sync.observed === observedQuery) return;
    const ackIndex = sync.pending.indexOf(observedQuery);
    if (ackIndex >= 0) sync.pending.splice(0, ackIndex + 1);
    else sync.pending.length = 0;
    sync.observed = observedQuery;
  }, [observedQuery]);

  const replaceParams = useCallback(
    (change: (params: URLSearchParams) => void) => {
      const sync = syncRef.current;
      if (sync.observed !== observedQuery) {
        const ackIndex = sync.pending.indexOf(observedQuery);
        if (ackIndex >= 0) sync.pending.splice(0, ackIndex + 1);
        else sync.pending.length = 0;
        sync.observed = observedQuery;
      }
      const pending = sync.pending;
      const baseQuery = pending.length ? pending[pending.length - 1] : observedQuery;
      const params = new URLSearchParams(baseQuery);
      change(params);
      const query = params.toString();
      if (query === baseQuery) return;
      pending.push(query);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [observedQuery, pathname, router],
  );

  const handlePresetChange = useCallback(
    (rawPreset: string) => {
      const preset = REPORT_DATE_RANGES.includes(rawPreset as ReportDateRange)
        ? (rawPreset as ReportDateRange)
        : 'this_month';
      replaceParams((params) => {
        params.set('range', preset);
        if (preset !== 'custom') {
          const range = getAdminAttendanceReportsPresetDateRange(preset);
          params.set('startDate', range.startDate);
          params.set('endDate', range.endDate);
        } else {
          params.delete('startDate');
          params.delete('endDate');
        }
      });
    },
    [replaceParams],
  );

  const calendarRangeValid = isValidAdminAttendanceReportsDateRange(startDate, endDate);
  const rangeTooLong = calendarRangeValid && !isWithinAdminAttendanceReportsMaxSpan(startDate, endDate);
  const customRangeValid = calendarRangeValid && !rangeTooLong;

  return (
    <div className="w-full sm:w-auto sm:min-w-64 space-y-3">
      <div className="w-full bg-input border border-border-input rounded-lg shadow-card">
        <AdminAttendanceReportsSearchableDropdown
          options={DATE_RANGE_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
          value={value}
          onChange={(nextValue) => handlePresetChange(String(nextValue))}
          placeholder={t('reports.AdminReportsDateFilterDropdown.text_12e1289bac')}
          testId="admin_attendance-admin_attendance-date-filter-dropdown-filter"
        />
      </div>
      {value === 'custom' ? (
        <div className="space-y-2 rounded-lg border border-border bg-card p-3" data-testid="admin-attendance-reports-date-filter-custom-range">
          <AdminAttendanceReportsDateRangePicker
            startDate={startDate}
            endDate={endDate}
            onChange={(nextStartDate, nextEndDate) =>
              replaceParams((params) => {
                params.set('range', 'custom');
                if (nextStartDate) params.set('startDate', nextStartDate);
                else params.delete('startDate');
                if (nextEndDate) params.set('endDate', nextEndDate);
                else params.delete('endDate');
              })
            }
          />
          <p
            className={customRangeValid ? 'text-xs text-secondary' : 'text-xs text-danger-text'}
            role="status"
            data-testid="admin-attendance-reports-date-range-status"
          >
            {customRangeValid
              ? t('reports.admin_reports_main.customRangeHelp')
              : rangeTooLong
                ? t('reports.admin_reports_main.dateRangeTooLong')
                : t('reports.admin_reports_main.dateRangeInvalid')}
          </p>
        </div>
      ) : null}
    </div>
  );
}
