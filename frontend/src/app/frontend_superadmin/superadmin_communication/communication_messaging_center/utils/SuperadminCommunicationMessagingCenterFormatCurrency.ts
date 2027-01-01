/**
 * Formats a monetary amount from its smallest currency unit into a locale-aware string.
 * @description Feature-owned currency formatting boundary. The caller must pass the active i18n locale.
 * @param amount Integer in the backend-provided smallest currency unit.
 * @param currency ISO 4217 currency code.
 * @param locale Active BCP 47 application locale.
 * @edge-case Handles zero-decimal JPY/KRW and three-decimal KWD/BHD/OMR currencies.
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

export const SuperadminCommunicationMessagingFormatCurrency = (
  amount: number,
  currency: string,
  locale: string,
): string => {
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
