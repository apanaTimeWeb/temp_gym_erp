// RESPONSIBILITY: Single-conversion minor-unit currency formatter for member_membership_overview.
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND']);
const THREE_DECIMAL_CURRENCIES = new Set(['BHD', 'KWD', 'OMR']);

export function memberMembershipFormatCurrency(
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
  const major = (Number.isFinite(amountMinor) ? amountMinor : 0) / 10 ** decimals;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(major);
}
