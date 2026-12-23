// RESPONSIBILITY: Pure deterministic domain helpers for billing-invoices-management (status mapping, BigInt minor units, date presets, CSV safety — Rules 73, 109, 124).
// FLOW: DTOs/Services/Mappers -> pure domain functions (zero NestJS/DB/IO imports).

import { getCurrencyMinorExponent, isValidIso4217Currency } from '@/core/utils/minor-unit.utils';

import {
  DEFAULT_UNCONFIGURED_RECOVERY_POLICY,
  SUPERADMIN_INVOICES_ERROR_CODES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';
import { SuperadminInvoiceInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';

import type {
  InvoiceDateRangePreset,
  InvoiceDbStatus,
  InvoiceRecoveryCenterWirePayload,
  InvoiceResponseStatus,
  NormalizedInvoiceFilters,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DECIMAL_PATTERN = /^\d+(?:\.(\d+))?$/;
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

/** Validates a YYYY-MM-DD calendar string strictly (rejects impossible dates like 2026-02-30). */
export function isValidCalendarDate(value: string): boolean {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() + 1 === month &&
    probe.getUTCDate() === day
  );
}

/** Formats a UTC Date as YYYY-MM-DD. */
function formatUtcDate(date: Date): string {
  const y = String(date.getUTCFullYear());
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Subtracts calendar months while clamping day-of-month to target month end. */
function subtractUtcMonthsClamped(date: Date, months: number): Date {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  start.setUTCMonth(start.getUTCMonth() - months);
  const lastDay = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
  ).getUTCDate();
  start.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return start;
}

/** Resolves FE date preset strings into inclusive YYYY-MM-DD bounds matching FE DateRangeUtils. */
export function resolveInvoicePresetRange(
  preset: InvoiceDateRangePreset | undefined,
  now: Date = new Date(),
): { startDate?: string; endDate?: string } {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  switch (preset) {
    case 'this_month':
      return {
        startDate: formatUtcDate(new Date(Date.UTC(year, month, 1))),
        endDate: formatUtcDate(now),
      };
    case 'last_month':
      return {
        startDate: formatUtcDate(new Date(Date.UTC(year, month - 1, 1))),
        endDate: formatUtcDate(new Date(Date.UTC(year, month, 0))),
      };
    case 'last_3_months':
      return {
        startDate: formatUtcDate(subtractUtcMonthsClamped(now, 3)),
        endDate: formatUtcDate(now),
      };
    case 'last_6_months':
      return {
        startDate: formatUtcDate(subtractUtcMonthsClamped(now, 6)),
        endDate: formatUtcDate(now),
      };
    case 'this_year':
      return {
        startDate: formatUtcDate(new Date(Date.UTC(year, 0, 1))),
        endDate: formatUtcDate(new Date(Date.UTC(year, 11, 31))),
      };
    default:
      return {};
  }
}

/** Validates explicit bounds or fills preset bounds cleanly while enforcing startDate <= endDate. */
export function normalizeInvoiceFilters(input: {
  search?: string;
  status?: NormalizedInvoiceFilters['status'];
  range?: InvoiceDateRangePreset;
  startDate?: string;
  endDate?: string;
  now?: Date;
}): NormalizedInvoiceFilters {
  let startDate = input.startDate;
  let endDate = input.endDate;
  if (!startDate && !endDate && input.range) {
    const preset = resolveInvoicePresetRange(input.range, input.now);
    startDate = preset.startDate;
    endDate = preset.endDate;
  }
  if (startDate && !isValidCalendarDate(startDate)) {
    throw new SuperadminInvoiceInvalidPayloadException(
      'startDate must be a valid YYYY-MM-DD calendar date.',
      SUPERADMIN_INVOICES_ERROR_CODES.INVALID_DATE_RANGE,
    );
  }
  if (endDate && !isValidCalendarDate(endDate)) {
    throw new SuperadminInvoiceInvalidPayloadException(
      'endDate must be a valid YYYY-MM-DD calendar date.',
      SUPERADMIN_INVOICES_ERROR_CODES.INVALID_DATE_RANGE,
    );
  }
  if (startDate && endDate && startDate > endDate) {
    throw new SuperadminInvoiceInvalidPayloadException(
      'startDate must not be after endDate.',
      SUPERADMIN_INVOICES_ERROR_CODES.INVALID_DATE_RANGE,
    );
  }
  return {
    ...(input.search ? { search: input.search } : {}),
    ...(input.status ? { status: input.status } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  };
}

/** Converts major-unit manual payment amount to exact BigInt minor units with zero float drift. */
export function convertMajorToMinorUnits(amount: number, currency: string): bigint {
  const code = currency.toUpperCase();
  if (!isValidIso4217Currency(code)) {
    throw new SuperadminInvoiceInvalidPayloadException('Currency must be a valid ISO-4217 code.');
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new SuperadminInvoiceInvalidPayloadException(
      'Payment amount must be a finite positive number.',
      SUPERADMIN_INVOICES_ERROR_CODES.AMOUNT_OUT_OF_RANGE,
    );
  }
  const normalized = amount.toString();
  const match = DECIMAL_PATTERN.exec(normalized);
  if (!match) {
    throw new SuperadminInvoiceInvalidPayloadException(
      'Payment amount must be a plain decimal number without exponent notation.',
      SUPERADMIN_INVOICES_ERROR_CODES.AMOUNT_OUT_OF_RANGE,
    );
  }
  const exponent = getCurrencyMinorExponent(code);
  const fraction = match[1] ?? '';
  if (fraction.length > exponent) {
    throw new SuperadminInvoiceInvalidPayloadException(
      `Payment amount exceeds ${exponent} decimal place(s) allowed for ${code}.`,
      SUPERADMIN_INVOICES_ERROR_CODES.AMOUNT_OUT_OF_RANGE,
    );
  }
  const [wholePart = '0'] = normalized.split('.');
  const paddedFraction = fraction.padEnd(exponent, '0');
  const minor = BigInt(`${wholePart}${paddedFraction}`);
  if (minor <= 0n || minor > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new SuperadminInvoiceInvalidPayloadException(
      'Payment amount exceeds supported safe integer minor-unit bounds.',
      SUPERADMIN_INVOICES_ERROR_CODES.AMOUNT_OUT_OF_RANGE,
    );
  }
  return minor;
}

/** Converts PostgreSQL integer/bigint strings safely into JS numbers without silent precision loss. */
export function toSafeInteger(raw: string | number, label: string): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || !Number.isSafeInteger(num)) {
    throw new SuperadminInvoiceInvalidPayloadException(
      `${label} exceeds safe integer bounds.`,
      SUPERADMIN_INVOICES_ERROR_CODES.AMOUNT_OUT_OF_RANGE,
    );
  }
  return num;
}

/** Maps DB invoice statuses to FE SaaSInvoiceSchema status literals truthfully. */
export function mapDbInvoiceStatusToWire(status: InvoiceDbStatus): InvoiceResponseStatus {
  if (status === 'PAID') return 'PAID';
  if (status === 'OVERDUE') return 'OVERDUE';
  if (status === 'FAILED') return 'FAILED';
  return 'PENDING';
}

/** Generates deterministic human-readable unique invoice number with crypto randomness suffix. */
export function buildManualInvoiceNumber(issuedAt: Date, randomHex: string): string {
  const yyyymm = `${issuedAt.getUTCFullYear()}${String(issuedAt.getUTCMonth() + 1).padStart(2, '0')}`;
  return `INV-${yyyymm}-${randomHex.toUpperCase()}`;
}

/** Escapes LIKE/ILIKE wildcard characters so user search never acts as a pattern glob. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

/** Neutralizes spreadsheet formula injection (CWE-1236) and quotes RFC-4180 CSV cells. */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Reads verified string fields from platform_settings.invoice_recovery_policy JSON or falls back honestly. */
export function parseRecoveryPolicyJson(
  raw: Record<string, unknown> | null | undefined,
): InvoiceRecoveryCenterWirePayload['policy'] {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_UNCONFIGURED_RECOVERY_POLICY };
  }
  const pick = (key: keyof typeof DEFAULT_UNCONFIGURED_RECOVERY_POLICY): string => {
    const val = raw[key];
    return typeof val === 'string' && val.trim().length > 0
      ? val.trim()
      : DEFAULT_UNCONFIGURED_RECOVERY_POLICY[key];
  };
  return {
    firstRetry: pick('firstRetry'),
    secondRetry: pick('secondRetry'),
    finalRetry: pick('finalRetry'),
    gracePeriod: pick('gracePeriod'),
    autoSuspend: pick('autoSuspend'),
  };
}
