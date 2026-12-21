// RESPONSIBILITY: Extracts only safe plain-text 4xx backend messages without exposing 5xx internals, SQL, HTML, or stacks.
// DATA FLOW: caught error → getSafeHrStaffErrorMessage → safe plain-text message or null.

import { getSafeHrStaffErrorMessage } from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  const safe = getSafeHrStaffErrorMessage(error, '');
  return safe ? safe : null;
}
