// RESPONSIBILITY: Pure domain helpers for member status/method mapping, billing-cycle pricing, and date math (zero ORM imports, Rules 71, 89, 95, 109).
// FLOW: Services/Repositories/Mappers -> pure domain functions.

import type {
  ManagerBillingCycle,
  ManagerMemberFeStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';
import type {
  DbMemberStatus,
  DbPaymentMethod,
  RawPlanRow,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';

/** Converts integer/bigint string safely to non-negative integer minor units. */
export function toNonNegativeInt(val: number | string | null | undefined): number {
  const num = Number(val ?? 0);
  return Number.isFinite(num) && num > 0 ? Math.trunc(num) : 0;
}

/** Escapes PostgreSQL LIKE/ILIKE metacharacters preventing wildcard injection. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Maps DB member status enum to FE wire status (honest enum bridge). */
export function mapDbMemberStatusToFe(status: DbMemberStatus, dueMinor: number): ManagerMemberFeStatus {
  if (status === 'BLACKLISTED') return 'BANNED';
  if (status === 'INACTIVE') return 'SUSPENDED';
  if (status === 'FROZEN') return 'FROZEN';
  if (status === 'EXPIRED') return 'EXPIRED';
  return dueMinor > 0 ? 'PENDING' : 'ACTIVE';
}

/** Maps FE status update to authoritative DB enum (`BANNED->BLACKLISTED`, `SUSPENDED->INACTIVE`). */
export function mapFeMemberStatusToDb(status: ManagerMemberFeStatus): DbMemberStatus {
  if (status === 'BANNED') return 'BLACKLISTED';
  if (status === 'SUSPENDED') return 'INACTIVE';
  if (status === 'FROZEN') return 'FROZEN';
  if (status === 'EXPIRED') return 'EXPIRED';
  return 'ACTIVE';
}

/** Normalizes flexible FE payment method labels into DB payments_method_enum. */
export function normalizePaymentMethod(raw?: string): DbPaymentMethod {
  const upper = (raw ?? 'CASH').trim().toUpperCase().replace(/\s+/g, '_');
  if (upper === 'UPI') return 'UPI';
  if (upper === 'CARD') return 'CARD';
  if (upper === 'NETBANKING' || upper === 'NET_BANKING') return 'ONLINE_GATEWAY';
  if (upper === 'BANK_TRANSFER') return 'BANK_TRANSFER';
  if (upper === 'CHEQUE') return 'CHEQUE';
  return 'CASH';
}

/** Computes authoritative plan total minor units strictly from DB pricing catalog (Rule 109). */
export function computePlanChargeMinor(
  plan: RawPlanRow,
  cycle: ManagerBillingCycle | string,
  customDays?: number,
): { totalMinor: number; durationDays: number } {
  const normalized = cycle.toUpperCase();
  const base1 = toNonNegativeInt(plan.price_1_month_minor) || toNonNegativeInt(plan.price_minor);
  if (normalized === 'QUARTERLY' || normalized === '3_MONTH') {
    return { totalMinor: toNonNegativeInt(plan.price_3_month_minor) || base1 * 3, durationDays: 90 };
  }
  if (normalized === 'HALF_YEARLY' || normalized === '6_MONTH') {
    return { totalMinor: toNonNegativeInt(plan.price_6_month_minor) || base1 * 6, durationDays: 180 };
  }
  if (normalized === 'YEARLY' || normalized === '12_MONTH') {
    return { totalMinor: toNonNegativeInt(plan.price_12_month_minor) || base1 * 12, durationDays: 365 };
  }
  if (normalized === 'CUSTOM' && customDays && customDays > 0) {
    const perDay = toNonNegativeInt(plan.price_custom_minor) || Math.round(base1 / 30);
    return { totalMinor: perDay * customDays, durationDays: customDays };
  }
  return { totalMinor: base1, durationDays: Math.max(1, plan.duration_days || 30) };
}

/** Adds days to civil YYYY-MM-DD returning YYYY-MM-DD. */
export function addCivilDays(dateStr: string, days: number): string {
  const dt = new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, Math.trunc(days)));
  return dt.toISOString().slice(0, 10);
}

/** Maps free-text diet goal to FE dietPlanSnapshot enum. */
export function mapDietGoalToType(
  goal: string,
): 'WEIGHT_LOSS' | 'MUSCLE_GAIN' | 'MAINTENANCE' | 'KETO' | 'VEGAN' | 'OTHER' {
  const upper = goal.trim().toUpperCase();
  if (upper.includes('LOSS') || upper.includes('FAT')) return 'WEIGHT_LOSS';
  if (upper.includes('GAIN') || upper.includes('MUSCLE') || upper.includes('BULK')) return 'MUSCLE_GAIN';
  if (upper.includes('KETO')) return 'KETO';
  if (upper.includes('VEGAN')) return 'VEGAN';
  if (upper.includes('MAINT')) return 'MAINTENANCE';
  return 'OTHER';
}
