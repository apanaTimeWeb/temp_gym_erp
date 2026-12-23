// RESPONSIBILITY: Computes tenant business-timezone YYYY-MM-DD calendar dates without relying on server/device TZ (Rules 71 & 124).
// FLOW: UTC Date + tenant IANA timezone -> formatDateInTimezone() -> date-only YYYY-MM-DD string.

const FALLBACK_TIMEZONE = 'Asia/Kolkata';

/**
 * Formats a UTC Date instant into a date-only `YYYY-MM-DD` string in the tenant's IANA business timezone.
 * Never rely on host server local timezone or mobile device timezone for day boundaries (Rules 71 & 124).
 *
 * @param instant - UTC Date instance.
 * @param ianaTimezone - Valid IANA timezone string (e.g. "Asia/Kolkata", "UTC").
 * @returns Date-only `YYYY-MM-DD` string in the specified timezone.
 */
export function formatDateInTimezone(
  instant: Date,
  ianaTimezone: string = FALLBACK_TIMEZONE,
): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: ianaTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(instant);
}

/**
 * Validates that a candidate string is a real IANA timezone supported by Node's Intl runtime.
 *
 * @param timezone - Candidate IANA timezone string.
 * @returns True strictly when Intl accepts the timezone without throwing RangeError.
 */
export function isValidIanaTimezone(timezone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}
