// RESPONSIBILITY: Pure domain helpers for tenant-TZ period bounds, renewal rate, BIGINT minor conversion, and sorting (Rules 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import type {
  PlanRevenuePeriod,
  PlanRevenueSortDir,
  PlanRevenueSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-constants/admin-finance-plan-revenue-analytics.constants';
import type {
  PlanRevenueDateWindow,
  PlanRevenueRecordView,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-types/admin-finance-plan-revenue-analytics.types';

function formatTodayInTz(now: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

function monthStart(dateStr: string, offset: number): string {
  const [y, m] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1 + offset, 1)).toISOString().slice(0, 10);
}

function monthEnd(dateStr: string, offset: number): string {
  const [y, m] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) + offset, 0)).toISOString().slice(0, 10);
}

export function resolvePlanRevenueWindow(
  period: PlanRevenuePeriod,
  timezone: string,
  now: Date = new Date(),
): PlanRevenueDateWindow {
  const today = formatTodayInTz(now, timezone);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));

  switch (period) {
    case 'THIS_MONTH':
      return { period, startDate: monthStart(today, 0), endDate: monthEnd(today, 0), timezone };
    case 'LAST_MONTH':
      return { period, startDate: monthStart(today, -1), endDate: monthEnd(today, -1), timezone };
    case 'THIS_QUARTER': {
      const qStartMonth = Math.floor((month - 1) / 3) * 3;
      const start = new Date(Date.UTC(year, qStartMonth, 1)).toISOString().slice(0, 10);
      const end = new Date(Date.UTC(year, qStartMonth + 3, 0)).toISOString().slice(0, 10);
      return { period, startDate: start, endDate: end, timezone };
    }
    case 'THIS_YEAR':
      return { period, startDate: `${year}-01-01`, endDate: `${year}-12-31`, timezone };
  }
}

export function computeRenewalRate(repeatMembers: number, distinctMembers: number): number {
  if (distinctMembers <= 0 || repeatMembers <= 0) return 0;
  return Math.round((repeatMembers / distinctMembers) * 1000) / 10;
}

export function toMinorString(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  return BigInt(String(value).trim() || '0').toString();
}

export function toSafeMinorNumber(minorStr: string): number {
  const num = Number(minorStr);
  return Number.isSafeInteger(num) ? num : 0;
}

export function sortPlanRevenueRows(
  rows: readonly PlanRevenueRecordView[],
  sortKey: PlanRevenueSortKey,
  sortDir: PlanRevenueSortDir,
): PlanRevenueRecordView[] {
  const factor = sortDir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'planName': cmp = a.planName.localeCompare(b.planName); break;
      case 'tier': cmp = a.tier.localeCompare(b.tier); break;
      case 'totalRevenue': cmp = BigInt(a.totalRevenueMinor) < BigInt(b.totalRevenueMinor) ? -1 : BigInt(a.totalRevenueMinor) > BigInt(b.totalRevenueMinor) ? 1 : 0; break;
      case 'activeSubscriptions': cmp = a.activeSubscriptions - b.activeSubscriptions; break;
      case 'newSignups': cmp = a.newSignups - b.newSignups; break;
      case 'renewalRate': cmp = a.renewalRate - b.renewalRate; break;
    }
    return cmp === 0 ? a.planName.localeCompare(b.planName) : cmp * factor;
  });
}
