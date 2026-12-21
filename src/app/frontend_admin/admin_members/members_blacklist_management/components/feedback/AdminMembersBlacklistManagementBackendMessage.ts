// RESPONSIBILITY: Extracts only safe plain-text 4xx backend messages without exposing 5xx internals, SQL, HTML, or stacks.
// DATA FLOW: caught error → getSafeBlacklistErrorMessage → safe plain-text message or null.

import { getSafeBlacklistErrorMessage } from '@/app/frontend_admin/admin_members/members_blacklist_management/utils/AdminMembersBlacklistManagementSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  const safe = getSafeBlacklistErrorMessage(error, '');
  return safe ? safe : null;
}
