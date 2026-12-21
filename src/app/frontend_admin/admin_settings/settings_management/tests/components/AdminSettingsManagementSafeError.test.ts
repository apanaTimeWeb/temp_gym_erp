import { StatusCodes } from 'http-status-codes';
import { describe, expect, it } from 'vitest';
import { getSafeAdminSettingsManagementErrorMessage } from '@/app/frontend_admin/admin_settings/settings_management/components/feedback/AdminSettingsManagementSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_settings/settings_management/components/feedback/AdminSettingsManagementBackendMessage';

describe('AdminSettingsManagementSafeError', () => {
  it('allows concise plain-text 4xx messages', () => {
    const err = Object.assign(new Error('Invalid GST number format.'), { statusCode: StatusCodes.BAD_REQUEST });
    expect(getSafeAdminSettingsManagementErrorMessage(err)).toBe('Invalid GST number format.');
    expect(getAdminBackendMessage(err)).toBe('Invalid GST number format.');
  });

  it('masks 5xx errors and internal diagnostics', () => {
    expect(
      getSafeAdminSettingsManagementErrorMessage(
        Object.assign(new Error('Internal failure'), { statusCode: StatusCodes.INTERNAL_SERVER_ERROR }),
      ),
    ).toBeNull();
    expect(getSafeAdminSettingsManagementErrorMessage(new Error('UPDATE settings SET x = 1 WHERE id = 2'))).toBeNull();
    expect(getSafeAdminSettingsManagementErrorMessage(new Error('PrismaClientKnownRequestError'))).toBeNull();
    expect(getSafeAdminSettingsManagementErrorMessage(new Error('<script>alert(1)</script>'))).toBeNull();
    expect(getSafeAdminSettingsManagementErrorMessage(new Error('line1\nline2'))).toBeNull();
    expect(getAdminBackendMessage(new Error('ECONNREFUSED 127.0.0.1:5432'))).toBeNull();
  });

  it('masks overly long messages and non-error inputs', () => {
    expect(getSafeAdminSettingsManagementErrorMessage(new Error('x'.repeat(201)))).toBeNull();
    expect(getSafeAdminSettingsManagementErrorMessage(null)).toBeNull();
    expect(getSafeAdminSettingsManagementErrorMessage({ message: '   ' })).toBeNull();
  });
});
