// RESPONSIBILITY: Pure domain helpers for tenant-TZ performance periods, branch filter normalization, and status derivation.
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { HR_PERF_DEFAULTS } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-constants/admin-hr-performance-analytics.constants';

import type {
  HrPerfDateWindow,
  HrPerfPeriod,
  HrPerfStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';

function getTenantYearMonth(timezone: string, now: Date): { year: number; monthIdx: number } {
  let tz = timezone;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  } catch {
    tz = HR_PERF_DEFAULTS.TIMEZONE;
  }
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit' }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
  const monthIdx = Number(parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1) - 1;
  return { year, monthIdx };
}

function fmtDate(year: number, monthIdx: number, day: number): string {
  return new Date(Date.UTC(year, monthIdx, day)).toISOString().slice(0, 10);
}

/** Resolves THIS_MONTH / LAST_MONTH / THIS_QUARTER into inclusive tenant-TZ date bounds. */
export function buildHrPerfWindow(period: HrPerfPeriod, timezone: string, now: Date = new Date()): HrPerfDateWindow {
  const { year, monthIdx } = getTenantYearMonth(timezone, now);
  if (period === 'LAST_MONTH') {
    return { period, startDate: fmtDate(year, monthIdx - 1, 1), endDate: fmtDate(year, monthIdx, 0), timezone };
  }
  if (period === 'THIS_QUARTER') {
    const qStart = Math.floor(monthIdx / 3) * 3;
    return { period, startDate: fmtDate(year, qStart, 1), endDate: fmtDate(year, qStart + 3, 0), timezone };
  }
  return { period, startDate: fmtDate(year, monthIdx, 1), endDate: fmtDate(year, monthIdx + 1, 0), timezone };
}

export function normalizeBranchFilter(branchId: string | undefined): string | undefined {
  if (!branchId) return undefined;
  const trimmed = branchId.trim();
  if (!trimmed || trimmed === HR_PERF_DEFAULTS.ALL_BRANCHES_TOKEN) return undefined;
  return trimmed;
}

/** Deterministic status band derived purely from real attendance logs (no fake rating bias). */
export function derivePerformanceStatus(attendancePct: number, attendanceLogsCount: number): HrPerfStatus {
  if (attendanceLogsCount <= 0) return 'AVERAGE';
  if (attendancePct >= HR_PERF_DEFAULTS.EXCELLENT_ATTENDANCE_MIN) return 'EXCELLENT';
  if (attendancePct >= HR_PERF_DEFAULTS.AVERAGE_ATTENDANCE_MIN) return 'AVERAGE';
  return 'POOR';
}
