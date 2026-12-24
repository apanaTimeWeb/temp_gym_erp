// RESPONSIBILITY: Verifies safe error masking, numeric 403 detection, tenant query scope guard, and fail-closed confirm hook.
// DATA FLOW: test cases → SafeError / QueryKeys / Confirm hook → assertions.

import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeBlacklistErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_members/members_blacklist_management/utils/AdminMembersBlacklistManagementSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_members/members_blacklist_management/components/feedback/AdminMembersBlacklistManagementBackendMessage';
import {
  ADMIN_BLACKLIST_QUERY_KEYS,
  isSameBlacklistTenantScope,
} from '@/app/frontend_admin/admin_members/members_blacklist_management/constants/AdminMembersBlacklistManagementQueryKeys';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_members/members_blacklist_management/hooks/useAdminMembersBlacklistManagementConfirm';

describe('members_blacklist_management safe error, scope guard, and fail-closed confirm', () => {
  it('passes plain-text 4xx messages through and masks 5xx/SQL/HTML/stack text', () => {
    expect(getSafeBlacklistErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Member is already blacklisted.' }, 'fallback')).toBe('Member is already blacklisted.');
    expect(getSafeBlacklistErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Database crashed' }, 'fallback')).toBe('fallback');
    expect(getSafeBlacklistErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, 'fallback')).toBe('fallback');
    expect(getSafeBlacklistErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM blacklist' }, 'fallback')).toBe('fallback');
    expect(getAdminBackendMessage(new Error('raw-internal-crash'))).toBeNull();
    expect(getAdminBackendMessage({ statusCode: StatusCodes.NOT_FOUND, message: 'Blacklist entry not found' })).toBe('Blacklist entry not found');
  });

  it('detects HTTP 403 strictly from numeric status fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ response: { status: StatusCodes.FORBIDDEN } })).toBe(true);
    expect(isForbiddenStatusError({ message: '403 Forbidden' })).toBe(false);
  });

  it('matches tenantScope object strictly at queryKey[1] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_BLACKLIST_QUERY_KEYS.scopedKey(scope, 'list');
    expect(isSameBlacklistTenantScope(key, scope)).toBe(true);
    expect(isSameBlacklistTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameBlacklistTenantScope(key, { ...scope, branchId: '11111111-1111-4111-8111-111111111102' })).toBe(false);
    expect(isSameBlacklistTenantScope(['admin_blacklist', 'invalid'], scope)).toBe(false);
  });

  it('fails closed when confirm context is unavailable', async () => {
    const { result } = renderHook(() => useAdminNavigationLayoutConfirm());
    await expect(result.current.confirm({ title: 'Remove entry', message: 'Confirm?' })).resolves.toBe(false);
  });
});
