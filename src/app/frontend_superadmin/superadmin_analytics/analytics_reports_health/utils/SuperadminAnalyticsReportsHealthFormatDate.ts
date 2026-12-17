import { format, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

/** Formats ISO date/timestamp strings safely using date-fns and locale without raw Date in JSX. */
export function formatSuperadminAnalyticsReportsHealthDate(
  value: string | null | undefined,
  locale: string,
): string {
  if (!value) return '—';
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return format(parsed, 'PP', { locale: locale.toLowerCase().startsWith('hi') ? hi : enUS });
}
