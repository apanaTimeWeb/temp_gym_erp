import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeStaffDuesErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/utils/AdminFinanceStaffDuesManagementSafeError';
import {
  ADMIN_FINANCE_STAFF_DUES_MANAGEMENT_QUERY_KEYS,
  isSameStaffDuesTenantScope,
} from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/constants/AdminFinanceStaffDuesManagementQueryKeys';

describe('staff dues safe error and tenant scope helpers', () => {
  const fallback = 'Generic retry message';

  it('passes safe plain-text 4xx messages through', () => {
    expect(getSafeStaffDuesErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Amount exceeds current due.' }, fallback)).toBe('Amount exceeds current due.');
  });

  it('masks 5xx errors and unsafe SQL/HTML/script/stack text', () => {
    expect(getSafeStaffDuesErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' }, fallback)).toBe(fallback);
    expect(getSafeStaffDuesErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM users' }, fallback)).toBe(fallback);
    expect(getSafeStaffDuesErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, fallback)).toBe(fallback);
    expect(getSafeStaffDuesErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'javascript:void(0)' }, fallback)).toBe(fallback);
    expect(getSafeStaffDuesErrorMessage(new Error('403 forbidden text'), fallback)).toBe(fallback);
  });

  it('detects 403 only from numeric status or statusCode fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError(new Error('HTTP 403 Forbidden'))).toBe(false);
    expect(isForbiddenStatusError({ status: '403' })).toBe(false);
  });

  it('checks tenantScope strictly at queryKey[1..4] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_FINANCE_STAFF_DUES_MANAGEMENT_QUERY_KEYS.scopedKey(scope, 'staff', {});
    expect(isSameStaffDuesTenantScope(key, scope)).toBe(true);
    expect(isSameStaffDuesTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameStaffDuesTenantScope(key, { ...scope, branchId: '11111111-1111-4111-8111-111111111102' })).toBe(false);
    expect(isSameStaffDuesTenantScope(key, { ...scope, role: 'manager' })).toBe(false);
    expect(isSameStaffDuesTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameStaffDuesTenantScope(undefined, scope)).toBe(false);
  });
});
