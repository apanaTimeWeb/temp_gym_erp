import { StatusCodes } from 'http-status-codes';
import { describe, expect, it } from 'vitest';
import { getSafeAdminSecurityPermissionsManagementErrorMessage } from '@/app/frontend_admin/admin_security/security_permissions_management/components/feedback/AdminSecurityPermissionsManagementSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_security/security_permissions_management/components/feedback/AdminSecurityPermissionsManagementBackendMessage';

describe('AdminSecurityPermissionsManagementSafeError', () => {
  it('allows concise plain-text 4xx messages', () => {
    const err = Object.assign(new Error('Permission key is not valid.'), { statusCode: StatusCodes.BAD_REQUEST });
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage(err)).toBe('Permission key is not valid.');
    expect(getAdminBackendMessage(err)).toBe('Permission key is not valid.');
  });

  it('masks 5xx errors and internal diagnostics', () => {
    expect(
      getSafeAdminSecurityPermissionsManagementErrorMessage(
        Object.assign(new Error('Internal error'), { statusCode: StatusCodes.INTERNAL_SERVER_ERROR }),
      ),
    ).toBeNull();
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage(new Error('DELETE FROM permissions WHERE id = 1'))).toBeNull();
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage(new Error('PrismaClientKnownRequestError'))).toBeNull();
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage(new Error('<script>alert(1)</script>'))).toBeNull();
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage(new Error('line1\nline2'))).toBeNull();
    expect(getAdminBackendMessage(new Error('ECONNREFUSED 127.0.0.1:5432'))).toBeNull();
  });

  it('masks overly long messages and non-error inputs', () => {
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage(new Error('x'.repeat(201)))).toBeNull();
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage(null)).toBeNull();
    expect(getSafeAdminSecurityPermissionsManagementErrorMessage({ message: '   ' })).toBeNull();
  });
});
