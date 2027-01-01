// RESPONSIBILITY: Pure domain helpers for tenant-timezone date windows, civil dates, phone/Aadhaar masking, and CSV formula safety (zero ORM deps).
// FLOW: Services/Repositories/Mappers -> pure domain functions -> deterministic validated outputs.

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import {
  MEMBERS_DIR_CSV_HEADERS,
  MEMBERS_DIR_LIMITS,
  MEMBERS_DIR_MASK_PREFIX,
  MEMBERS_DIR_PATTERNS,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';
import { MembersDirInvalidExpiryRangeException } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions';

import type {
  RawMemberExportRow,
  TenantDateBounds,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';

/** Validates a civil ISO calendar date (`YYYY-MM-DD`) rejecting impossible dates like Feb-30. */
export function parseStrictCivilDate(value: string): string {
  const trimmed = value.trim();
  const match = MEMBERS_DIR_PATTERNS.CIVIL_DATE.exec(trimmed);
  if (!match) throw new MembersDirInvalidExpiryRangeException();
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new MembersDirInvalidExpiryRangeException();
  }
  return trimmed;
}

/** Validates an optional custom expiry date range ensuring `from <= to`. */
export function normalizeExpiryRange(
  expiryFrom?: string,
  expiryTo?: string,
): { from?: string; to?: string } {
  const from = expiryFrom?.trim() ? parseStrictCivilDate(expiryFrom) : undefined;
  const to = expiryTo?.trim() ? parseStrictCivilDate(expiryTo) : undefined;
  if (from && to && from > to) throw new MembersDirInvalidExpiryRangeException();
  return { from, to };
}

/** Formats a Date or SQL date string into `YYYY-MM-DD` cleanly without local-TZ drift. */
export function formatCivilDate(value: Date | string | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  return value.length >= 10 ? value.slice(0, 10) : value;
}

function addDaysCivil(ymd: string, days: number): string {
  return new Date(Date.UTC(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, Number(ymd.slice(8, 10)) + days))
    .toISOString()
    .slice(0, 10);
}

/** Computes tenant-timezone civil date windows for summary KPIs and expiry filters (Rules 71, 124). */
export function computeTenantDateBounds(now: Date, rawTimezone: string | null | undefined): TenantDateBounds {
  const tz = rawTimezone && isValidIanaTimezone(rawTimezone) ? rawTimezone : MEMBERS_DIR_LIMITS.DEFAULT_TIMEZONE;
  const today = formatDateInTimezone(now, tz);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const monthStart = `${today.slice(0, 7)}-01`;
  const monthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  const nextStart = new Date(Date.UTC(year, month, 1));
  const nextMonthStart = nextStart.toISOString().slice(0, 10);
  const nextMonthEnd = new Date(Date.UTC(nextStart.getUTCFullYear(), nextStart.getUTCMonth() + 1, 0))
    .toISOString()
    .slice(0, 10);
  return { today, weekEnd: addDaysCivil(today, 7), monthStart, monthEnd, nextMonthStart, nextMonthEnd };
}

/** Masks a phone number matching FE `maskSensitiveData`: first 2 + `****` + last 4 digits. */
export function maskMemberPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.length < 6 ? '****' : `${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

/** Masks decrypted Aadhaar leaving only last 4 digits visible (`••••XXXX`). */
export function maskAadhaarTrailingFour(plaintext: string): string {
  if (!plaintext) return '';
  return plaintext.length <= 4 ? MEMBERS_DIR_MASK_PREFIX : `${MEMBERS_DIR_MASK_PREFIX}${plaintext.slice(-4)}`;
}

function startsWithCsvFormula(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0xfeff) continue;
    const ch = value[i];
    return ch === '=' || ch === '+' || ch === '@' || ch === '-';
  }
  return false;
}

/** Neutralizes spreadsheet formula injection (CWE-1236) and RFC4180 double-quote escapes one CSV cell. */
export function escapeCsvCell(value: string): string {
  const safe = startsWithCsvFormula(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Builds deterministic privacy-minimized 7-column CSV matching AdminMembersCreateExportCsv.ts. */
export function buildMembersCsv(rows: readonly RawMemberExportRow[]): string {
  const lines: string[] = [MEMBERS_DIR_CSV_HEADERS.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.id,
        row.full_name,
        row.branch_name,
        row.plan_name ?? '',
        row.status,
        formatCivilDate(row.join_date) || formatCivilDate(row.created_at),
        formatCivilDate(row.expiry_date),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return lines.join('\n');
}
