export interface DaysLeftResult {
  daysLeft: number;
  isExpired: boolean;
  isExpiringSoon: boolean; // < 7 days
  label: string;
}

/**
 * Calculates remaining days until expiry.
 * If past date: isExpired = true, label = 'Expired'
 * If < 7 days: isExpiringSoon = true
 */
export function getDaysLeft(expiryDateStr?: string | null, referenceDate: Date = new Date()): DaysLeftResult {
  if (!expiryDateStr) {
    return {
      daysLeft: 0,
      isExpired: true,
      isExpiringSoon: true,
      label: 'Expired',
    };
  }

  const expiry = new Date(expiryDateStr);
  if (isNaN(expiry.getTime())) {
    return {
      daysLeft: 0,
      isExpired: true,
      isExpiringSoon: true,
      label: 'Expired',
    };
  }

  // Calculate day difference based on UTC/calendar days
  const diffTime = expiry.getTime() - referenceDate.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return {
      daysLeft: diffDays,
      isExpired: true,
      isExpiringSoon: true,
      label: 'Expired',
    };
  }

  return {
    daysLeft: diffDays,
    isExpired: false,
    isExpiringSoon: diffDays <= 7,
    label: diffDays === 1 ? '1 day left' : `${diffDays} days left`,
  };
}

/**
 * Formats a date string in Indian Standard Time (IST, Asia/Kolkata) as "DD MMM YYYY".
 * Example: "18 Nov 2026"
 */
export function formatIstDate(dateStr?: string | null, locale: string = 'en'): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '—';
  const intlLocale = locale.startsWith('hi') ? 'hi-IN' : 'en-IN';

  return new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

/**
 * Formats a date string in IST with full time for tooltips.
 * Example: "18 Nov 2026, 02:30:15 PM IST"
 */
export function formatIstFullDateTime(dateStr?: string | null, locale: string = 'en'): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '—';
  const intlLocale = locale.startsWith('hi') ? 'hi-IN' : 'en-IN';

  const formatted = new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date);

  return `${formatted} IST`;
}
