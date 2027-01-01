/**
 * Formats a monetary amount from its smallest unit to a locale-aware display string.
 * @param amount  Integer in smallest unit (e.g., 9999 for ₹99.99)
 * @param currency ISO 4217 currency code (e.g., 'INR', 'USD', 'EUR')
 * @param locale  BCP 47 locale string (e.g., 'en-IN', 'nl-NL', 'en-US')
 */
const CURRENCY_SUBUNIT_DIGITS: Readonly<Record<string, number>> = {
  INR: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  AED: 2,
  SGD: 2,
  AUD: 2,
  CAD: 2,
  JPY: 0,
  KRW: 0,
  BHD: 3,
  KWD: 3,
  OMR: 3,
};

export const formatCurrency = (amount: number, currency: string, locale: string): string => {
  const normalizedCurrency = currency.trim().toUpperCase();
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(normalizedCurrency)) return '—';
  try {
    const digits =
      CURRENCY_SUBUNIT_DIGITS[normalizedCurrency] ??
      new Intl.NumberFormat(locale, { style: 'currency', currency: normalizedCurrency }).resolvedOptions()
        .maximumFractionDigits ??
      2;
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: normalizedCurrency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount / 10 ** digits);
  } catch {
    return '—';
  }
};
