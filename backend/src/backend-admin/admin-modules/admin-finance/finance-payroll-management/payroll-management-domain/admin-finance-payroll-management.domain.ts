// RESPONSIBILITY: Pure payroll balance math, status derivation, PG error guard, and ISO-4217 checks (zero ORM deps, Rules 109, 118, 119).
// FLOW: Orchestrator -> deterministic validated state computation.

import { PAYROLL_PATTERNS } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import {
  PayrollInvalidAmountException,
  PayrollInvalidCurrencyException,
  PayrollReversalRequiredException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-exceptions/admin-finance-payroll-management.exceptions';
import { PayrollStatus } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';

export interface ComputedPayrollAmounts {
  readonly totalMinor: number;
  readonly paidMinor: number;
  readonly pendingMinor: number;
  readonly status: PayrollStatus;
  readonly paidDeltaMinor: number;
}

const VALID_PAYROLL_CURRENCIES: ReadonlySet<string> = new Set(
  typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('currency').map((c) => c.toUpperCase())
    : ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD'],
);

/** Validates uppercase ISO-4217 3-letter currency code against authoritative currency registry (Rule 109). */
export function assertPayrollCurrency(raw: string): string {
  const code = raw.trim().toUpperCase();
  if (!PAYROLL_PATTERNS.ISO_CURRENCY.test(code) || !VALID_PAYROLL_CURRENCIES.has(code)) {
    throw new PayrollInvalidCurrencyException();
  }
  return code;
}

/** Derives canonical status strictly from exact integer minor-unit amounts (`pending = total - paid`). */
export function derivePayrollStatus(totalMinor: number, paidMinor: number): PayrollStatus {
  if (totalMinor === 0 || paidMinor === totalMinor) return PayrollStatus.PAID;
  return paidMinor > 0 ? PayrollStatus.PARTIAL : PayrollStatus.PENDING;
}

/** Computes exact balances enforcing `0 <= paid <= total` and monotonic paid progression (Rule 119). */
export function computePayrollAmounts(
  totalMinor: number,
  paidMinor: number,
  previousPaidMinor: number = 0,
): ComputedPayrollAmounts {
  if (!Number.isSafeInteger(totalMinor) || !Number.isSafeInteger(paidMinor) || totalMinor < 0 || paidMinor < 0) {
    throw new PayrollInvalidAmountException();
  }
  if (paidMinor > totalMinor) throw new PayrollInvalidAmountException();
  if (paidMinor < previousPaidMinor) throw new PayrollReversalRequiredException();

  return {
    totalMinor,
    paidMinor,
    pendingMinor: totalMinor - paidMinor,
    status: derivePayrollStatus(totalMinor, paidMinor),
    paidDeltaMinor: paidMinor - previousPaidMinor,
  };
}

/** Detects PostgreSQL unique constraint violation (`23505`). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
