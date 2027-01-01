// RESPONSIBILITY: Defines regression tests for AdminSecurityAuditLogsExplorerRedactMetadata.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_audit_logs/audit_logs_explorer/tests/utils/AdminSecurityAuditLogsExplorerRedactMetadata.test.ts)

import { describe, expect, it } from 'vitest';
import { redactAdminAuditMetadata, redactAdminAuditText } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerRedactMetadata';

describe('redactAdminAuditMetadata', () => {
  it('redacts sensitive keys recursively without mutating source values', () => {
    const source = { actor: 'Admin', email: 'a@example.com', nested: { token: 'secret', changed: 'ok' } };
    expect(redactAdminAuditMetadata(source)).toEqual({ actor: 'Admin', email: '[REDACTED]', nested: { token: '[REDACTED]', changed: 'ok' } });
    expect(source.email).toBe('a@example.com');
  });

  it('preserves UUID identifiers while still redacting phone numbers', () => {
    const uuid = 'a1000000-0000-4000-8000-000000000001';
    expect(redactAdminAuditText(uuid)).toBe(uuid);
    expect(redactAdminAuditText('call +91 98765 43210 now')).toBe('call [REDACTED_PHONE]now');
  });
});
