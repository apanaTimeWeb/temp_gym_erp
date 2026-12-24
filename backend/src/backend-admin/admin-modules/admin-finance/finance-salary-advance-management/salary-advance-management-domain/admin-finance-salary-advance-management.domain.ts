// RESPONSIBILITY: Pure validation helpers for salary advance amount bounds, ISO-4217 currency, and disbursement date (zero ORM deps, Rule 109).
// FLOW: Orchestrator -> deterministic validators.

import {
  SALARY_ADVANCE_LIMITS,
  SALARY_ADVANCE_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';
import {
  SalaryAdvanceInvalidAmountException,
  SalaryAdvanceInvalidCurrencyException,
  SalaryAdvanceInvalidDateException,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-exceptions/admin-finance-salary-advance-management.exceptions';

/** Enforces strictly positive integer minor units matching PostgreSQL `integer` column bounds. */
export function assertAdvanceAmountMinor(raw: number): number {
  if (!Number.isSafeInteger(raw) || raw <= 0 || raw > SALARY_ADVANCE_LIMITS.MAX_SAFE_MINOR) {
    throw new SalaryAdvanceInvalidAmountException();
  }
  return raw;
}

/** Validates uppercase 3-letter ISO-4217 currency code (Rule 109). */
export function assertAdvanceCurrency(raw: string): string {
  const code = raw.trim().toUpperCase();
  if (!SALARY_ADVANCE_PATTERNS.ISO_CURRENCY.test(code)) {
    throw new SalaryAdvanceInvalidCurrencyException();
  }
  return code;
}

/** Parses optional disbursement date strictly; falls back to current UTC instant. */
export function parseAdvanceDisbursedAt(raw: string | undefined): Date {
  if (!raw) return new Date();
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) throw new SalaryAdvanceInvalidDateException();
  return d;
}
