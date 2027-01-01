import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeBranchesDirectoryErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectorySafeError';
import {
  ADMIN_BRANCHES_QUERY_KEYS,
  isSameBranchesTenantScope,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryQueryKeys';

describe('branches directory safe error and tenant scope helpers', () => {
  const fallback = 'Generic retry message';

  it('passes safe plain-text 4xx messages through and masks 5xx/unsafe text', () => {
    expect(getSafeBranchesDirectoryErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Branch not found.' }, fallback)).toBe('Branch not found.');
    expect(getSafeBranchesDirectoryErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' }, fallback)).toBe(fallback);
    expect(getSafeBranchesDirectoryErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM branches' }, fallback)).toBe(fallback);
    expect(getSafeBranchesDirectoryErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, fallback)).toBe(fallback);
    expect(getSafeBranchesDirectoryErrorMessage(new Error('403 forbidden text'), fallback)).toBe(fallback);
  });

  it('detects 403 only from numeric status or statusCode fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError(new Error('HTTP 403 Forbidden'))).toBe(false);
    expect(isForbiddenStatusError({ status: '403' })).toBe(false);
  });

  it('checks tenantScope strictly at queryKey[1..4] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_BRANCHES_QUERY_KEYS.scopedKey(scope, 'detail', 'b1');
    expect(isSameBranchesTenantScope(key, scope)).toBe(true);
    expect(isSameBranchesTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameBranchesTenantScope(key, { ...scope, branchId: '11111111-1111-4111-8111-111111111102' })).toBe(false);
    expect(isSameBranchesTenantScope(key, { ...scope, role: 'manager' })).toBe(false);
    expect(isSameBranchesTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameBranchesTenantScope(undefined, scope)).toBe(false);
  });
});
