// RESPONSIBILITY: Single-conversion minor-unit currency formatter & idempotency key generator for member_dashboard_overview.
// DATA FLOW: Raw integer minor units + ISO-4217 currency + locale -> formatted display string.

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND']);
const THREE_DECIMAL_CURRENCIES = new Set(['BHD', 'KWD', 'OMR']);

export function memberDashboardFormatCurrency(
  amountMinor: number,
  currency = 'INR',
  locale = 'en-IN',
): string {
  const code = (currency || 'INR').toUpperCase();
  const decimals = ZERO_DECIMAL_CURRENCIES.has(code)
    ? 0
    : THREE_DECIMAL_CURRENCIES.has(code)
      ? 3
      : 2;
  const divisor = 10 ** decimals;
  const major = (Number.isFinite(amountMinor) ? amountMinor : 0) / divisor;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(major);
}

export function createMemberDashboardIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 15) | 64;
  bytes[8] = (bytes[8]! & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
