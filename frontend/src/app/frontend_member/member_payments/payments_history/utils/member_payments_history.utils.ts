// RESPONSIBILITY: Single-conversion minor-unit currency & locale-aware date formatters for member_payments_history.
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND']);
const THREE_DECIMAL_CURRENCIES = new Set(['BHD', 'KWD', 'OMR']);

export function memberPaymentsFormatCurrency(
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

export function memberPaymentsFormatDate(isoString: string | null, locale = 'en-IN'): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}

export function getPaymentStatusBadgeClass(status: string): string {
  const upper = status.toUpperCase();
  if (upper === 'PAID' || upper === 'SUCCESS' || upper === 'COMPLETED') {
    return 'bg-success-bg text-success-text';
  }
  if (upper === 'FAILED' || upper === 'REFUNDED' || upper === 'REVERSED' || upper === 'CANCELLED') {
    return 'bg-danger-bg text-danger-text';
  }
  return 'bg-warning-bg text-warning-text';
}
