import { format, isValid, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

/** Module-owned date formatting for the White-labeling feature using the approved date-fns contract. */
export function formatWhiteLabelingDate(value: string | number | Date | null | undefined, locale: string): string {
  if (value === null || value === undefined || value === '') return '—';
  let date: Date;
  if (value instanceof Date) date = value;
  else if (typeof value === 'number') date = new Date(value);
  else {
    const isoParsed = parseISO(value);
    date = isValid(isoParsed) ? isoParsed : new Date(value);
  }
  if (!isValid(date)) return '—';
  const resolvedLocale = locale.toLowerCase().startsWith('hi') ? hi : enUS;
  try {
    return format(date, 'MMM d, yyyy', { locale: resolvedLocale });
  } catch {
    return '—';
  }
}
