// RESPONSIBILITY: Extracts only safe plain-text 4xx backend messages without exposing 5xx internals, SQL, HTML, or stacks.
// DATA FLOW: caught error → getSafeMembersErrorMessage → safe plain-text message or null.

import { getSafeMembersErrorMessage } from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectorySafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  const safe = getSafeMembersErrorMessage(error, '');
  return safe ? safe : null;
}
