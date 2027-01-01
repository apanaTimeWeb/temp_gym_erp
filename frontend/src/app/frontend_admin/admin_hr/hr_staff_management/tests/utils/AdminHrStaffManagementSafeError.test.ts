// RESPONSIBILITY: Verifies safe error masking, numeric 403 detection, tenant query scope guard, and fail-closed confirm hook.
// DATA FLOW: test cases → SafeError / QueryKeys / Confirm hook → assertions.

import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeHrStaffErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_hr/hr_staff_management/components/feedback/AdminHrStaffManagementBackendMessage';
import {
  ADMIN_HR_QUERY_KEYS,
  isSameHrStaffTenantScope,
} from '@/app/frontend_admin/admin_hr/hr_staff_management/constants/AdminHrStaffManagementQueryKeys';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_hr/hr_staff_management/hooks/useAdminHrStaffManagementConfirm';

describe('hr_staff_management safe error, scope guard, and fail-closed confirm', () => {
  it('passes plain-text 4xx messages through and masks 5xx/SQL/HTML/stack text', () => {
    expect(getSafeHrStaffErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Duplicate phone number.' }, 'fallback')).toBe('Duplicate phone number.');
    expect(getSafeHrStaffErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal crash' }, 'fallback')).toBe('fallback');
    expect(getSafeHrStaffErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, 'fallback')).toBe('fallback');
    expect(getSafeHrStaffErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM staff' }, 'fallback')).toBe('fallback');
    expect(getAdminBackendMessage(new Error('raw-stack-message'))).toBeNull();
    expect(getAdminBackendMessage({ statusCode: StatusCodes.CONFLICT, message: 'Email already in use' })).toBe('Email already in use');
  });

  it('detects HTTP 403 strictly from numeric status fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ response: { status: StatusCodes.FORBIDDEN } })).toBe(true);
    expect(isForbiddenStatusError({ message: '403 Forbidden' })).toBe(false);
  });

  it('matches tenantScope object strictly at queryKey[1] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_HR_QUERY_KEYS.scopedKey(scope, 'staff');
    expect(isSameHrStaffTenantScope(key, scope)).toBe(true);
    expect(isSameHrStaffTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameHrStaffTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameHrStaffTenantScope(['admin_hr', 'not-an-object'], scope)).toBe(false);
  });

  it('fails closed when confirm context is unavailable', async () => {
    const { result } = renderHook(() => useAdminNavigationLayoutConfirm());
    await expect(result.current.confirm({ title: 'Delete staff', message: 'Confirm?' })).resolves.toBe(false);
  });
});
