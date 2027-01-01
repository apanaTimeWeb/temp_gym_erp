// RESPONSIBILITY: Pure domain helpers for payroll math, status/mode normalization, ledger balance, and PG error detection (Rules 71, 89, 109).
// FLOW: Services/Repositories -> pure deterministic functions (zero ORM imports).

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import {
  type PayrollPaymentModeCode,
  type PayrollStatusCode,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';

const MODE_ALIASES: Record<string, PayrollPaymentModeCode> = {
  cash: 'CASH',
  banktransfer: 'BANK_TRANSFER',
  bank_transfer: 'BANK_TRANSFER',
  netbanking: 'BANK_TRANSFER',
  upi: 'UPI',
  cheque: 'CHEQUE',
  check: 'CHEQUE',
  online: 'ONLINE_GATEWAY',
  onlinegateway: 'ONLINE_GATEWAY',
  online_gateway: 'ONLINE_GATEWAY',
};

/** Normalizes FE payment mode strings to canonical DB CHECK values (null if invalid). */
export function normalizePayrollPaymentMode(raw: string): PayrollPaymentModeCode | null {
  const key = raw.trim().toLowerCase().replaceAll(' ', '').replaceAll('-', '_');
  return MODE_ALIASES[key] ?? null;
}

/** Normalizes status input strictly to PENDING | PARTIAL | PAID (null if invalid). */
export function normalizePayrollStatus(raw: string): PayrollStatusCode | null {
  const upper = raw.trim().toUpperCase();
  if (upper === 'PENDING' || upper === 'PARTIAL' || upper === 'PAID') return upper;
  return null;
}

/** Derives canonical status strictly from exact minor-unit total & paid invariants. */
export function derivePayrollStatus(totalMinor: number, paidMinor: number): PayrollStatusCode {
  if (totalMinor === 0 || paidMinor >= totalMinor) return 'PAID';
  if (paidMinor <= 0) return 'PENDING';
  return 'PARTIAL';
}

/** Computes exact non-negative pending = total - paid minor units (satisfies DB CHECK). */
export function computePayrollAmounts(
  totalMinor: number,
  paidMinor: number,
): { totalMinor: number; paidMinor: number; pendingMinor: number; status: PayrollStatusCode } | null {
  if (!Number.isSafeInteger(totalMinor) || !Number.isSafeInteger(paidMinor)) return null;
  if (totalMinor < 0 || paidMinor < 0 || paidMinor > totalMinor) return null;
  return {
    totalMinor,
    paidMinor,
    pendingMinor: totalMinor - paidMinor,
    status: derivePayrollStatus(totalMinor, paidMinor),
  };
}

/** Parses SQL numeric/bigint strings safely to non-negative integers. */
export function toNonNegInt(val: number | string | null | undefined): number {
  const n = Number(val ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

/** Returns current YYYY-MM anchored to tenant IANA timezone (Rule 71). */
export function currentMonthInTimezone(timezone: string, now: Date = new Date()): string {
  return formatDateInTimezone(now, timezone).slice(0, 7);
}

/** Maps DB entry_type tokens to exact FE ledgerEntrySchema enum labels. */
export function mapLedgerEntryTypeLabel(
  entryType: string,
): 'Salary Generated' | 'Salary Paid' | 'Advance Given' | 'Due Paid' {
  const upper = entryType.trim().toUpperCase();
  if (upper === 'ADVANCE_GIVEN') return 'Advance Given';
  if (upper === 'DUE_PAID') return 'Due Paid';
  if (upper === 'SALARY_PAID') return 'Salary Paid';
  return 'Salary Generated';
}

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters. */
export function escapeLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Detects PostgreSQL unique constraint violation code 23505. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}
