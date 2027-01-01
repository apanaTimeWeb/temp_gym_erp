// RESPONSIBILITY: Extracts an already-provided safe backend/application message without exposing internal errors.
// DATA FLOW: Unknown error → getSafeAdminSecurityAuditLogsExplorerErrorMessage → safe plain-text string or null.
import { getSafeAdminSecurityAuditLogsExplorerErrorMessage } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/feedback/AdminSecurityAuditLogsExplorerSafeError';

export function getAdminBackendMessage(error: unknown): string | null {
  return getSafeAdminSecurityAuditLogsExplorerErrorMessage(error);
}
