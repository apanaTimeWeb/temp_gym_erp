// RESPONSIBILITY: Pure ORM-free domain logic for minor-unit integer safety, civil dates, period formatting, status mapping & XSS strip (Rules 46, 71, 89, 109).
// FLOW: Services / Mappers -> pure helpers (zero DB or NestJS imports).

import {
  TRAINER_EARNINGS_DEFAULT_CURRENCY,
  TRAINER_EARNINGS_MAX_ADVANCE_MINOR,
  TRAINER_EARNINGS_MIN_ADVANCE_MINOR,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';
import {
  TrainerEarningsInvalidAmountException,
  TrainerEarningsInvalidDateRangeException,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-exceptions/trainer-earnings-overview-and-ledger.exceptions';

import type { TrainerEarningsPayoutStatus } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PERIOD_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const ISO_CURRENCY_RE = /^[A-Z]{3}$/;

/** Converts PG integer/bigint string to safe JS integer minor unit (zero float division, Rule 109). */
export function toSafeMinorInt(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return 0;
  return parsed;
}

/** Normalizes ISO-4217 uppercase 3-letter currency code. */
export function normalizeCurrency(raw: string | null | undefined): string {
  const upper = raw?.trim().toUpperCase() ?? '';
  return ISO_CURRENCY_RE.test(upper) ? upper : TRAINER_EARNINGS_DEFAULT_CURRENCY;
}

/** Validates minor-unit advance amount (already in paise; never multiplies by 100 again!). */
export function assertAdvanceAmountMinor(amountMinor: number): number {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < TRAINER_EARNINGS_MIN_ADVANCE_MINOR || amountMinor > TRAINER_EARNINGS_MAX_ADVANCE_MINOR) {
    throw new TrainerEarningsInvalidAmountException();
  }
  return amountMinor;
}

/** Validates civil YYYY-MM-DD date string strictly. */
export function assertCivilDate(raw: string): string {
  const trimmed = raw.trim();
  if (!ISO_DATE_RE.test(trimmed)) throw new TrainerEarningsInvalidDateRangeException('Date must be in YYYY-MM-DD format.');
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new TrainerEarningsInvalidDateRangeException('Date is not a valid calendar day.');
  }
  return trimmed;
}

/** Validates optional startDate <= endDate filter window. */
export function normalizeDateRange(startRaw?: string, endRaw?: string): { startDate: string | null; endDate: string | null } {
  const startDate = startRaw ? assertCivilDate(startRaw) : null;
  const endDate = endRaw ? assertCivilDate(endRaw) : null;
  if (startDate && endDate && endDate < startDate) throw new TrainerEarningsInvalidDateRangeException();
  return { startDate, endDate };
}

/** Maps DB payroll status enum to FE wire payout status. */
export function toWirePayoutStatus(status: 'PENDING' | 'PARTIAL' | 'PAID'): TrainerEarningsPayoutStatus {
  if (status === 'PAID') return 'settled';
  if (status === 'PARTIAL') return 'processing';
  return 'pending';
}

/** Computes last calendar day (YYYY-MM-DD) for a YYYY-MM payroll period month. */
export function getPeriodEndDate(periodMonth: string): string {
  if (!PERIOD_MONTH_RE.test(periodMonth)) return `${periodMonth.slice(0, 7)}-28`;
  const [yearStr, monthStr] = periodMonth.split('-');
  const lastDay = new Date(Date.UTC(Number(yearStr), Number(monthStr), 0));
  return lastDay.toISOString().slice(0, 10);
}

/** Strips HTML tags and ASCII control characters from user-supplied advance reason (Rule 46). */
export function sanitizeAdvanceReason(reason: string): string {
  const withoutTags = reason.replace(/<[^>]*>/g, '');
  let cleaned = '';
  for (let i = 0; i < withoutTags.length; i += 1) {
    const code = withoutTags.charCodeAt(i);
    cleaned += code <= 0x1f || code === 0x7f ? ' ' : withoutTags[i];
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}
