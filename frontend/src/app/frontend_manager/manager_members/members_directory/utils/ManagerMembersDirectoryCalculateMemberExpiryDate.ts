import {
  BILLING_CYCLE_CUSTOM,
  BILLING_CYCLE_ONE_MONTH,
  BILLING_CYCLE_SIX_MONTHS,
  BILLING_CYCLE_THREE_MONTHS,
  BILLING_CYCLE_TWELVE_MONTHS,
} from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_billing_cycle.constants';

function parseUtcCivilDate(startDate: string | Date): Date | null {
  if (typeof startDate === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(startDate.trim());
    if (match) {
      const y = Number(match[1]);
      const m = Number(match[2]);
      const d = Number(match[3]);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return Number.isFinite(dt.getTime()) && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
        ? dt
        : null;
    }
    const parsed = new Date(startDate);
    return Number.isFinite(parsed.getTime())
      ? new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()))
      : null;
  }
  if (!Number.isFinite(startDate.getTime())) return null;
  return new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate()));
}

/** Calculates a cycle expiry date in pure UTC civil calendar math (no local-TZ drift; clamps Jan-31 -> Feb-28/29). */
export function ManagerMembersDirectoryCalculateMemberExpiryDate(
  startDate: string | Date,
  billingCycle: string,
  customDays: number = 0,
): string | null {
  const expiry = parseUtcCivilDate(startDate);
  if (!expiry) return null;

  const addMonthsClamped = (months: number) => {
    const day = expiry.getUTCDate();
    const targetMonth = expiry.getUTCMonth() + months;
    expiry.setUTCDate(1);
    expiry.setUTCMonth(targetMonth);
    const lastDay = new Date(Date.UTC(expiry.getUTCFullYear(), expiry.getUTCMonth() + 1, 0)).getUTCDate();
    expiry.setUTCDate(Math.min(day, lastDay));
  };

  const cycle = String(billingCycle ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (cycle === BILLING_CYCLE_ONE_MONTH || cycle === 'MONTHLY') addMonthsClamped(1);
  else if (cycle === BILLING_CYCLE_THREE_MONTHS || cycle === 'QUARTERLY') addMonthsClamped(3);
  else if (cycle === BILLING_CYCLE_SIX_MONTHS || cycle === 'HALF_YEARLY' || cycle === 'SEMIANNUAL') addMonthsClamped(6);
  else if (cycle === BILLING_CYCLE_TWELVE_MONTHS || cycle === 'YEARLY' || cycle === 'ANNUAL') addMonthsClamped(12);
  else if (cycle === BILLING_CYCLE_CUSTOM && Number.isSafeInteger(customDays) && customDays > 0) {
    expiry.setUTCDate(expiry.getUTCDate() + customDays);
  }

  return expiry.toISOString().slice(0, 10);
}
