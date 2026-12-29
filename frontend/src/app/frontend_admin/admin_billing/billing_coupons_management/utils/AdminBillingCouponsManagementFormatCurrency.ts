// RESPONSIBILITY: Formats documented coupon monetary values in the Admin module using the active interface locale.
// DATA FLOW: verified feature data → focused utility → formatted/normalized result → owning component or hook (admin_coupons/coupons_management/utils/AdminBillingCouponsManagementFormatCurrency.ts)

const DEFAULT_COUPON_CURRENCY_CODE = 'INR';
/** @description Formats documented coupon monetary values in the active interface locale and ISO-4217 currency. */
export function AdminCouponsFormatCurrency(amountMinor: number, locale: string, currency = DEFAULT_COUPON_CURRENCY_CODE): string {
  if (!Number.isFinite(amountMinor)) return '—';
  const safeCurrency = /^[A-Z]{3}$/.test(currency) ? currency : DEFAULT_COUPON_CURRENCY_CODE;
  const fractionDigits = new Intl.NumberFormat(locale, { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(locale, { style: 'currency', currency: safeCurrency, minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(amountMinor / (10 ** fractionDigits));
}
