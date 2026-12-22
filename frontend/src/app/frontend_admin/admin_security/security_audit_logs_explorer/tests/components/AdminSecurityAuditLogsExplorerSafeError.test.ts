import { StatusCodes } from 'http-status-codes';
import { describe, expect, it } from 'vitest';
import { getSafeAdminSecurityAuditLogsExplorerErrorMessage } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/feedback/AdminSecurityAuditLogsExplorerSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/feedback/AdminSecurityAuditLogsExplorerBackendMessage';

describe('AdminSecurityAuditLogsExplorerSafeError', () => {
  it('allows concise plain-text 4xx messages', () => {
    const err = Object.assign(new Error('Invalid date range provided.'), { statusCode: StatusCodes.BAD_REQUEST });
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage(err)).toBe('Invalid date range provided.');
    expect(getAdminBackendMessage(err)).toBe('Invalid date range provided.');
  });

  it('masks 5xx errors and internal diagnostics', () => {
    expect(
      getSafeAdminSecurityAuditLogsExplorerErrorMessage(
        Object.assign(new Error('Internal failure'), { statusCode: StatusCodes.INTERNAL_SERVER_ERROR }),
      ),
    ).toBeNull();
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage(new Error('SELECT * FROM audit_logs WHERE id = 1'))).toBeNull();
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage(new Error('PrismaClientKnownRequestError'))).toBeNull();
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage(new Error('<div>bad html</div>'))).toBeNull();
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage(new Error('line1\nline2'))).toBeNull();
    expect(getAdminBackendMessage(new Error('ECONNREFUSED 127.0.0.1:5432'))).toBeNull();
  });

  it('masks overly long messages and non-error inputs', () => {
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage(new Error('x'.repeat(201)))).toBeNull();
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage(null)).toBeNull();
    expect(getSafeAdminSecurityAuditLogsExplorerErrorMessage({ message: '   ' })).toBeNull();
  });
});
