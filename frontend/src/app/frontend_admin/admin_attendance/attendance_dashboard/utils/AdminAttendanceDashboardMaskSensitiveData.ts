// RESPONSIBILITY: Masks sensitive personal identifiers for Admin list and summary views.
// DATA FLOW: member API record → maskSensitiveData → masked phone display in attendance list views (admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardMaskSensitiveData.ts)

/**
 * Masks a phone number while preserving the first two and last four digits.
 * Non-digit input is returned in a canonical masked form without exposing the full value.
 */
export function maskSensitiveData(value: string | null | undefined): string {
  if (!value) return '—';
  const trimmed = value.trim();
  if (!trimmed) return '—';
  // Preserve values already masked by the backend (e.g. "••••••3210") instead of wiping trailing digits.
  if (/[•*]/.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 6) return '****';
  return `${digits.slice(0, 2)}****${digits.slice(-4)}`;
}
