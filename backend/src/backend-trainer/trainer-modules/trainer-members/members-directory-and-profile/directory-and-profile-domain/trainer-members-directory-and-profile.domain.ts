// RESPONSIBILITY: Pure domain helpers for billing cycle derivation, attendance day status, and progress conversions (zero ORM imports, Rule 89).
// FLOW: Mappers / Services -> pure domain functions -> safe wire DTOs.

/** Derives canonical billing cycle label from membership_plans.duration_days. */
export function deriveBillingCycle(durationDays: number | null): string {
  if (!durationDays || durationDays <= 0) {
    return 'MONTHLY';
  }
  if (durationDays >= 330) {
    return 'YEARLY';
  }
  if (durationDays >= 80) {
    return 'QUARTERLY';
  }
  return 'MONTHLY';
}

/** Maps DB attend_status_enum values to FE attendance calendar codes (P | A | L). */
export function mapAttendanceStatusCode(dbStatus: string): string {
  switch (dbStatus) {
    case 'PRESENT':
    case 'LATE':
      return 'P';
    case 'ABSENT':
      return 'A';
    case 'ON_LEAVE':
      return 'L';
    default:
      return 'UNRECORDED';
  }
}

/** Converts integer grams to rounded kg (weight metric, NOT currency). */
export function gramsToKg(grams: number | null): number {
  if (grams === null || !Number.isFinite(grams) || grams <= 0) {
    return 0;
  }
  return Math.round(grams / 10) / 100;
}

/** Converts integer basis points (0..10000) to percentage (0..100). */
export function bpsToPercent(bps: number | null): number | null {
  if (bps === null || !Number.isFinite(bps) || bps < 0) {
    return null;
  }
  return Math.round(bps) / 100;
}

/** Splits optional emergencyContact string into name and normalized phone parts safely. */
export function parseEmergencyContact(raw: string | undefined): {
  name: string | null;
  phone: string | null;
} {
  if (!raw || raw.trim().length === 0) {
    return { name: null, phone: null };
  }
  const trimmed = raw.trim();
  const parts = trimmed.split(/\s*[—–-]\s*|\s*,\s*/);
  const namePart = parts[0]?.trim() ?? '';
  const phonePart = parts[1]?.trim() ?? '';
  if (phonePart.length > 0 && /\d{7,}/.test(phonePart)) {
    return { name: namePart.slice(0, 120) || null, phone: phonePart.slice(0, 20) };
  }
  return { name: trimmed.slice(0, 120), phone: null };
}
