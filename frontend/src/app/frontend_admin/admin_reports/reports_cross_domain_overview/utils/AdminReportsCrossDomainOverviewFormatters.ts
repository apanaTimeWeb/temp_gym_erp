import { displayValue } from '@/lib/display_value';

function resolveNumberLocale(locale: string): string {
  return locale.startsWith('hi') ? 'hi-IN' : 'en-IN';
}

export function formatAdminReportsCurrency(
  minorUnits: number | null | undefined,
  currencyCode: string,
  locale: string,
): string {
  if (minorUnits === null || minorUnits === undefined || !Number.isFinite(minorUnits) || !currencyCode || !/^[A-Z]{3}$/.test(currencyCode)) {
    return displayValue(null);
  }
  const majorUnits = minorUnits / 100;
  return new Intl.NumberFormat(resolveNumberLocale(locale), {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(majorUnits);
}

export function formatAdminReportsCompactCurrency(
  minorUnits: number | null | undefined,
  currencyCode: string,
  locale: string,
): string {
  if (minorUnits === null || minorUnits === undefined || !Number.isFinite(minorUnits) || !currencyCode || !/^[A-Z]{3}$/.test(currencyCode)) {
    return displayValue(null);
  }
  const majorUnits = minorUnits / 100;
  return new Intl.NumberFormat(resolveNumberLocale(locale), {
    style: 'currency',
    currency: currencyCode,
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(majorUnits);
}

export function formatAdminReportsPercent(
  value: number | null | undefined,
  locale: string,
  signed = false,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return displayValue(null);
  }
  return new Intl.NumberFormat(resolveNumberLocale(locale), {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: signed ? 'exceptZero' : 'auto',
  }).format(value / 100);
}

export function formatAdminReportsCount(
  value: number | null | undefined,
  locale: string,
  signed = false,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return displayValue(null);
  }
  return new Intl.NumberFormat(resolveNumberLocale(locale), {
    maximumFractionDigits: 0,
    signDisplay: signed ? 'exceptZero' : 'auto',
  }).format(value);
}
