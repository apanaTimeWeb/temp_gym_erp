// RESPONSIBILITY: Pure domain helpers for tenant-TZ period bounds, margin/delta math, status classification, and BIGINT minor conversion (Rules 95, 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import type {
  BranchPnlPeriod,
  BranchPnlSortDir,
  BranchPnlSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-constants/admin-finance-branch-profit-and-loss.constants';
import type {
  BranchPnlDateWindow,
  BranchPnlRecordView,
  BranchPnlStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-types/admin-finance-branch-profit-and-loss.types';

const MS_PER_DAY = 86_400_000;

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

function addDays(dateStr: string, delta: number): string {
  const dt = new Date(`${dateStr}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

export function resolveBranchPnlWindow(
  period: BranchPnlPeriod,
  timezone: string,
  now: Date = new Date(),
): BranchPnlDateWindow {
  const today = formatTodayInTz(now, timezone);
  const year = today.slice(0, 4);
  let startDate: string;
  let endDate: string;

  switch (period) {
    case 'THIS_MONTH':
      startDate = monthStart(today, 0);
      endDate = monthEnd(today, 0);
      break;
    case 'LAST_MONTH':
      startDate = monthStart(today, -1);
      endDate = monthEnd(today, -1);
      break;
    case 'Q1':
      startDate = `${year}-01-01`;
      endDate = `${year}-03-31`;
      break;
    case 'Q2':
      startDate = `${year}-04-01`;
      endDate = `${year}-06-30`;
      break;
    case 'Q3':
      startDate = `${year}-07-01`;
      endDate = `${year}-09-30`;
      break;
    case 'Q4':
      startDate = `${year}-10-01`;
      endDate = `${year}-12-31`;
      break;
    case 'THIS_YEAR':
      startDate = `${year}-01-01`;
      endDate = `${year}-12-31`;
      break;
  }

  const spanDays = Math.floor((Date.parse(`${endDate}T00:00:00.000Z`) - Date.parse(`${startDate}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
  const prevEndDate = addDays(startDate, -1);
  const prevStartDate = addDays(prevEndDate, -(spanDays - 1));
  return { period, startDate, endDate, prevStartDate, prevEndDate, timezone };
}

export function toMinorBigInt(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined) return 0n;
  const raw = String(value).trim();
  return raw ? BigInt(raw) : 0n;
}

export function toSafeMinorNumber(value: bigint): number {
  const num = Number(value);
  return Number.isSafeInteger(num) ? num : 0;
}

export function computeMarginPct(revenue: bigint, expenses: bigint): number {
  if (revenue <= 0n) return expenses > 0n ? -100 : 0;
  const net = Number(revenue - expenses);
  const rev = Number(revenue);
  const pct = Math.round((net / rev) * 1000) / 10;
  return Math.max(-100, Math.min(100, pct));
}

export function classifyPnlStatus(netProfit: bigint): BranchPnlStatus {
  if (netProfit > 0n) return 'PROFITABLE';
  if (netProfit < 0n) return 'LOSS';
  return 'BREAKEVEN';
}

export function sortBranchPnlRecords(
  rows: readonly BranchPnlRecordView[],
  sortKey: BranchPnlSortKey,
  sortDir: BranchPnlSortDir,
): BranchPnlRecordView[] {
  const factor = sortDir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'branchName': cmp = a.branchName.localeCompare(b.branchName); break;
      case 'revenue': cmp = BigInt(a.revenueMinor) < BigInt(b.revenueMinor) ? -1 : BigInt(a.revenueMinor) > BigInt(b.revenueMinor) ? 1 : 0; break;
      case 'expenses': cmp = BigInt(a.expensesMinor) < BigInt(b.expensesMinor) ? -1 : BigInt(a.expensesMinor) > BigInt(b.expensesMinor) ? 1 : 0; break;
      case 'netProfit': cmp = BigInt(a.netProfitMinor) < BigInt(b.netProfitMinor) ? -1 : BigInt(a.netProfitMinor) > BigInt(b.netProfitMinor) ? 1 : 0; break;
      case 'marginPct': cmp = a.marginPct - b.marginPct; break;
    }
    return cmp === 0 ? a.branchName.localeCompare(b.branchName) : cmp * factor;
  });
}
