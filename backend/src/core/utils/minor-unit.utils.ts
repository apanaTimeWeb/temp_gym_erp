// RESPONSIBILITY: Enforces integer minor-unit monetary safety and ISO-4217 validation helpers (Rules 73, 109, 124).
// FLOW: Services/DTOs/Exports -> minor-unit helpers -> zero floating-point drift & explicit unit conversion.

const ISO_4217_PATTERN = /^[A-Z]{3}$/;

/**
 * Known currency exponent overrides (currencies that do NOT use 2 minor-unit decimals, Rule 124).
 */
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND']);
const THREE_DECIMAL_CURRENCIES = new Set(['BHD', 'KWD', 'OMR']);

/**
 * Validates that a currency code conforms strictly to 3-letter uppercase ISO-4217 (Rule 109).
 *
 * @param currency - Currency code candidate.
 * @returns True when currency is a 3-letter uppercase ISO-4217 code.
 */
export function isValidIso4217Currency(currency: string): boolean {
  return ISO_4217_PATTERN.test(currency);
}

/**
 * Returns the minor-unit decimal exponent for an ISO-4217 currency (Rule 124).
 *
 * @param currency - Uppercase ISO-4217 currency code.
 * @returns Number of fractional digits (0, 2, or 3).
 */
export function getCurrencyMinorExponent(currency: string): number {
  const code = currency.toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) {
    return 0;
  }
  if (THREE_DECIMAL_CURRENCIES.has(code)) {
    return 3;
  }
  return 2;
}

/**
 * Formats integer/bigint minor units into an exact major-unit decimal string without floating-point math.
 * Intended strictly for human-readable CSV/PDF exports (Rule 109); JSON APIs MUST return raw integers.
 *
 * @param amountMinor - Integer or bigint smallest-currency amount (e.g. 50000 for 500.00 INR).
 * @param currency - ISO-4217 currency code.
 * @returns Exact fixed-decimal string (e.g. "500.00").
 */
export function formatMinorUnitsForExport(amountMinor: number | bigint, currency: string): string {
  const raw = typeof amountMinor === 'bigint' ? amountMinor : BigInt(Math.trunc(amountMinor));
  const negative = raw < 0n;
  const abs = negative ? -raw : raw;
  const exponent = getCurrencyMinorExponent(currency);
  const sign = negative ? '-' : '';

  if (exponent === 0) {
    return `${sign}${abs.toString()}`;
  }

  const divisor = 10n ** BigInt(exponent);
  const major = abs / divisor;
  const fraction = (abs % divisor).toString().padStart(exponent, '0');
  return `${sign}${major.toString()}.${fraction}`;
}
