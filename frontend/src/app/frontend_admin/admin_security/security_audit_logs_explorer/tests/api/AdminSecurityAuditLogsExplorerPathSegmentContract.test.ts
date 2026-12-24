import { describe, expect, it } from 'vitest';
import * as urlConfigModule from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/config/admin_security_audit_logs_explorer.url_config';
import {
  ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API,
  ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_ROUTES,
} from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/config/admin_security_audit_logs_explorer.url_config';

describe('AdminSecurityAuditLogsExplorer URL path segment & Rule 11 contract', () => {
  it('declares its canonical internal route and strictly owns two exports', () => {
    expect(ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_ROUTES.root).toBe('/frontend_admin/admin_security/security_audit_logs_explorer');
    expect(Object.keys(urlConfigModule).sort()).toEqual([
      'ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API',
      'ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_ROUTES',
    ]);
  });

  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API.detail('valid-1')).toBe('/api/v1/admin/audit-logs/valid-1');
  });

  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API.detail('a/b?x#y')).toBe('/api/v1/admin/audit-logs/a%2Fb%3Fx%23y');
  });

  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API.detail(id)).toThrow(TypeError);
  });
});
