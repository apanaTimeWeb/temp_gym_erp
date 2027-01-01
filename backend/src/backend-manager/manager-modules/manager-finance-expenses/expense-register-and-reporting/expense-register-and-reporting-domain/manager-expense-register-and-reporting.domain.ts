// RESPONSIBILITY: Pure domain invariants, enum bridges, URL safety, LIKE escaping, and tenant-TZ date bounds (zero ORM imports, Rules 21, 71, 89, 95).
// FLOW: Services/Mappers -> pure helper functions.

import { isIP } from 'node:net';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import type { ManagerExpenseFePaymentMode, ManagerExpenseRangePreset } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import type {
  DbExpensePaymentMode,
  DbExpenseStatus,
  WireExpenseStatus,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';

const DB_TO_FE_MODE: Record<DbExpensePaymentMode, ManagerExpenseFePaymentMode> = {
  CASH: 'Cash', UPI: 'UPI', CARD: 'Card', BANK_TRANSFER: 'Bank Transfer', CHEQUE: 'Cheque', ONLINE_GATEWAY: 'NetBanking',
};
const FE_TO_DB_MODE: Partial<Record<ManagerExpenseFePaymentMode, DbExpensePaymentMode>> = {
  Cash: 'CASH', UPI: 'UPI', Card: 'CARD', 'Bank Transfer': 'BANK_TRANSFER', Cheque: 'CHEQUE', NetBanking: 'ONLINE_GATEWAY',
};

/** Maps authoritative DB status enum to FE wire enum (`APPROVED` -> `PAID`; `PENDING|DRAFT` -> `PENDING`). */
export function mapDbStatusToWire(status: DbExpenseStatus): WireExpenseStatus { return status === 'APPROVED' ? 'PAID' : 'PENDING'; }

/** Maps FE wire status to authoritative DB enum (`PAID` -> `APPROVED` per Rule 118). */
export function mapWireStatusToDb(status: WireExpenseStatus): DbExpenseStatus { return status === 'PAID' ? 'APPROVED' : 'PENDING'; }

/** Maps DB payment mode to FE display label. */
export function mapDbPaymentModeToWire(mode: DbExpensePaymentMode | null): ManagerExpenseFePaymentMode | undefined { return mode ? DB_TO_FE_MODE[mode] : undefined; }

/** Maps FE payment mode to DB CHECK enum (returns null when unsupported, e.g. `'Other'`). */
export function mapWirePaymentModeToDb(mode: ManagerExpenseFePaymentMode): DbExpensePaymentMode | null { return FE_TO_DB_MODE[mode] ?? null; }

const BLOCKED_RECEIPT_HOSTS = new Set(['localhost', 'localhost.localdomain', 'metadata.google.internal']);

function isPrivateReceiptIpv4(a: number, b: number): boolean {
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) || (a === 192 && b === 0) || a >= 224
  );
}

function isBlockedReceiptHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/\.+$/, '');
  if (!host || BLOCKED_RECEIPT_HOSTS.has(host) || host.endsWith('.local') || host.endsWith('.internal')) return true;
  const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  const ver = isIP(bare);
  if (ver === 4) {
    const [a = -1, b = -1] = bare.split('.').map(Number);
    return isPrivateReceiptIpv4(a, b);
  }
  if (ver === 6) {
    let normalized = bare.split('%')[0]?.toLowerCase() ?? '';
    const lastColon = normalized.lastIndexOf(':');
    if (lastColon !== -1 && normalized.slice(lastColon + 1).includes('.')) {
      const octets = normalized.slice(lastColon + 1).split('.').map(Number);
      if (octets.length !== 4 || octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return true;
      const h1 = ((octets[0] ?? 0) << 8) | (octets[1] ?? 0);
      const h2 = ((octets[2] ?? 0) << 8) | (octets[3] ?? 0);
      normalized = `${normalized.slice(0, lastColon + 1)}${h1.toString(16)}:${h2.toString(16)}`;
    }
    const parts = normalized.split('::');
    if (parts.length > 2) return true;
    const left = parts[0] ? parts[0].split(':') : [];
    const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
    const missing = 8 - left.length - right.length;
    if (parts.length === 1 && missing !== 0) return true;
    if (parts.length === 2 && missing < 0) return true;
    const full = parts.length === 2 ? [...left, ...Array<string>(missing).fill('0'), ...right] : left;
    const g = full.map((seg) => Number.parseInt(seg || '0', 16));
    if (g.length !== 8 || g.some((v) => Number.isNaN(v))) return true;
    if (g.every((v) => v === 0) || (g.slice(0, 7).every((v) => v === 0) && g[7] === 1)) return true;
    if (((g[0] ?? 0) & 0xfe00) === 0xfc00 || ((g[0] ?? 0) & 0xffc0) === 0xfe80 || ((g[0] ?? 0) & 0xff00) === 0xff00) return true;
    if (g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 1) return true;
    const mapped = g.slice(0, 5).every((v) => v === 0) && (g[5] === 0xffff || g[5] === 0);
    const v4Translated = g.slice(0, 4).every((v) => v === 0) && g[4] === 0xffff && g[5] === 0;
    const nat64 = g[0] === 0x0064 && g[1] === 0xff9b && g.slice(2, 6).every((v) => v === 0);
    if (mapped || v4Translated || nat64) return isPrivateReceiptIpv4(((g[6] ?? 0) >> 8) & 0xff, (g[6] ?? 0) & 0xff);
    if (g[0] === 0x2002) return isPrivateReceiptIpv4(((g[1] ?? 0) >> 8) & 0xff, (g[1] ?? 0) & 0xff);
  }
  return false;
}

/** Accepts strictly public http:// or https:// URLs blocking XSS schemes, userinfo, and SSRF targets. */
export function isSafeHttpReceiptUrl(value: string): boolean {
  if ([...value].some((ch) => ch.charCodeAt(0) <= 0x20 || ch.charCodeAt(0) === 0x7f)) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.username !== '' || parsed.password !== '') return false;
    return !isBlockedReceiptHost(parsed.hostname);
  } catch {
    return false;
  }
}

/** Escapes PostgreSQL LIKE/ILIKE metacharacters preventing wildcard injection. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function lastDayOfMonth(year: number, month1Based: number): string {
  const dt = new Date(Date.UTC(year, month1Based, 0));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function shiftMonth(year: number, month1Based: number, delta: number): { year: number; month: number } {
  const dt = new Date(Date.UTC(year, month1Based - 1 + delta, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}

/** Returns current calendar month `[YYYY-MM-01, YYYY-MM-last]` anchored to tenant IANA timezone (Rule 71). */
export function resolveCurrentMonthBounds(timezone: string, now: Date = new Date()): { from: string; to: string } {
  const todayStr = formatDateInTimezone(now, timezone);
  const year = Number(todayStr.slice(0, 4));
  const month = Number(todayStr.slice(5, 7));
  return { from: `${year}-${pad2(month)}-01`, to: lastDayOfMonth(year, month) };
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Validates YYYY-MM-DD format and real Gregorian calendar existence (rejects 2026-02-31). */
export function isValidExpenseCivilDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

/** Resolves optional inclusive civil-date bounds for supported range presets in tenant timezone. */
export function resolveExpenseDateRange(
  range: ManagerExpenseRangePreset,
  timezone: string,
  startDate?: string,
  endDate?: string,
  now: Date = new Date(),
): { from?: string; to?: string; invalid?: boolean } {
  if (startDate !== undefined && !isValidExpenseCivilDate(startDate)) return { invalid: true };
  if (endDate !== undefined && !isValidExpenseCivilDate(endDate)) return { invalid: true };
  if (startDate !== undefined && endDate !== undefined && startDate > endDate) return { invalid: true };
  if (range === 'all') return {};
  if (range === 'custom') {
    if (!startDate || !endDate) {
      return { invalid: true };
    }
    return { from: startDate, to: endDate };
  }
  const todayStr = formatDateInTimezone(now, timezone);
  const year = Number(todayStr.slice(0, 4));
  const month = Number(todayStr.slice(5, 7));

  if (range === 'this_month') return resolveCurrentMonthBounds(timezone, now);
  if (range === 'last_month') {
    const prev = shiftMonth(year, month, -1);
    return { from: `${prev.year}-${pad2(prev.month)}-01`, to: lastDayOfMonth(prev.year, prev.month) };
  }
  if (range === 'last_3_months') {
    const start = shiftMonth(year, month, -2);
    return { from: `${start.year}-${pad2(start.month)}-01`, to: lastDayOfMonth(year, month) };
  }
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}
