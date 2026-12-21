// RESPONSIBILITY: Extracts an already-provided safe backend/application message without exposing internal errors.
// DATA FLOW: Unknown error → getSafeAdminSecurityPermissionsManagementErrorMessage → safe plain-text string or null.
import { getSafeAdminSecurityPermissionsManagementErrorMessage } from '@/app/frontend_admin/admin_security/security_permissions_management/components/feedback/AdminSecurityPermissionsManagementSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSecurityPermissionsManagementErrorMessage(error);
}
