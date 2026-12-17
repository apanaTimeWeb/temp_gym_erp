// RESPONSIBILITY: Pure calendar preset bounds and date parameter validation helpers.

/** Returns YYYY-MM-DD bounds for a Health Report date preset. */
export function getSuperadminAnalyticsReportsHealthPresetRange(
  preset: string,
  now = new Date(),
): { from: string; to: string } {
  const year = now.getFullYear();
  const month = now.getMonth();
  const format = (date: Date): string => {
    const targetYear = date.getFullYear();
    const targetMonth = String(date.getMonth() + 1).padStart(2, '0');
    const targetDay = String(date.getDate()).padStart(2, '0');
    return `${targetYear}-${targetMonth}-${targetDay}`;
  };
  const subtractMonthsClamped = (date: Date, amount: number): Date => {
    const result = new Date(date.getFullYear(), date.getMonth(), 1);
    result.setMonth(result.getMonth() - amount);
    const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    result.setDate(Math.min(date.getDate(), lastDay));
    return result;
  };
  switch (preset) {
    case 'THIS_MONTH':
      return { from: format(new Date(year, month, 1)), to: format(now) };
    case 'LAST_MONTH':
      return { from: format(new Date(year, month - 1, 1)), to: format(new Date(year, month, 0)) };
    case 'LAST_3_MONTHS':
      return { from: format(subtractMonthsClamped(now, 3)), to: format(now) };
    case 'LAST_6_MONTHS':
      return { from: format(subtractMonthsClamped(now, 6)), to: format(now) };
    case 'THIS_YEAR':
      return { from: format(new Date(year, 0, 1)), to: format(new Date(year, 11, 31)) };
    default:
      return { from: '', to: '' };
  }
}

/** Validates a YYYY-MM-DD calendar date string. */
export function isValidSuperadminAnalyticsReportsHealthDateParam(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const calendarDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    calendarDate.getUTCFullYear() === Number(year) &&
    calendarDate.getUTCMonth() + 1 === Number(month) &&
    calendarDate.getUTCDate() === Number(day)
  );
}
