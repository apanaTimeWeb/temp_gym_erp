// RESPONSIBILITY: Pure domain helpers for strict ISO date-range validation and branch filter normalization.
// FLOW: QueryService -> pure helpers (zero ORM deps).

import { MEM_GROWTH_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-constants/admin-sales-membership-growth-report.constants';
import { MemGrowthInvalidRangeException } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-exceptions/admin-sales-membership-growth-report.exceptions';

import type { MemGrowthDateWindow } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-types/admin-sales-membership-growth-report.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

export function buildMemGrowthDateWindow(from: string, to: string, timezone: string): MemGrowthDateWindow {
  if (!isValidIsoDate(from) || !isValidIsoDate(to) || from > to) throw new MemGrowthInvalidRangeException();
  const spanDays = Math.floor((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
  if (spanDays <= 0 || spanDays > MEM_GROWTH_DEFAULTS.MAX_RANGE_DAYS) throw new MemGrowthInvalidRangeException();
  let tz = timezone;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  } catch {
    tz = MEM_GROWTH_DEFAULTS.TIMEZONE;
  }
  return { from, to, timezone: tz };
}

export function normalizeBranchFilter(branchId: string | undefined): string | undefined {
  if (!branchId) return undefined;
  const trimmed = branchId.trim();
  if (!trimmed || trimmed === MEM_GROWTH_DEFAULTS.ALL_BRANCHES_TOKEN) return undefined;
  return trimmed;
}
