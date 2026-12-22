// RESPONSIBILITY: Extracts an already-provided safe plain-text backend/application message without leaking 5xx internals, SQL, HTML, or stacks.
// DATA FLOW: caught error → getSafeProfileErrorMessage → safe plain-text message or null.

import { getSafeProfileErrorMessage } from '@/app/frontend_admin/admin_profile/profile_overview/utils/AdminProfileOverviewSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeProfileErrorMessage(error);
}
