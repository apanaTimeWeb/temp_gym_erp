// RESPONSIBILITY: Extracts only safe plain-text 4xx backend messages without exposing 5xx internals, SQL, HTML, or stacks.
// DATA FLOW: caught error → getSafeHealthAlertsErrorMessage → safe plain-text message or null.

import { getSafeHealthAlertsErrorMessage } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/utils/AdminGymsHealthAlertsMonitoringSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  const safe = getSafeHealthAlertsErrorMessage(error, '');
  return safe ? safe : null;
}
