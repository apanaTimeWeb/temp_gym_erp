// RESPONSIBILITY: Extracts an already-provided safe backend/application message without exposing internal errors.
// DATA FLOW: Unknown error → getSafeAdminSettingsManagementErrorMessage → safe plain-text string or null.
import { getSafeAdminSettingsManagementErrorMessage } from '@/app/frontend_admin/admin_settings/settings_management/components/feedback/AdminSettingsManagementSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSettingsManagementErrorMessage(error);
}
