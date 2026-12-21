// RESPONSIBILITY: Extracts an already-provided safe plain-text backend/application message without leaking 5xx internals, SQL, HTML, or stacks.
// DATA FLOW: caught error → getSafeNavigationErrorMessage → safe plain-text message or null.

import { getSafeNavigationErrorMessage } from '@/app/frontend_admin/admin_navigation/utils/AdminNavigationLayoutSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeNavigationErrorMessage(error);
}
