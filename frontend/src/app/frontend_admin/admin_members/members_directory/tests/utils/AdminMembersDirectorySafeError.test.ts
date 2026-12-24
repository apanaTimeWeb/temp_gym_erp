// RESPONSIBILITY: Verifies safe error masking, numeric 403 detection, and tenant query scope guard.
// DATA FLOW: test cases → SafeError / QueryKeys / BackendMessage → assertions.

import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeMembersErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectorySafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_members/members_directory/components/feedback/AdminMembersDirectoryBackendMessage';
import {
  ADMIN_MEMBERS_QUERY_KEYS,
  isSameMembersTenantScope,
} from '@/app/frontend_admin/admin_members/members_directory/constants/AdminMembersDirectoryQueryKeys';

describe('members_directory safe error and tenant scope helpers', () => {
  it('passes plain-text 4xx messages through and masks 5xx/SQL/HTML/stack text', () => {
    expect(getSafeMembersErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Invalid date range.' }, 'fallback')).toBe('Invalid date range.');
    expect(getSafeMembersErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Database down' }, 'fallback')).toBe('fallback');
    expect(getSafeMembersErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, 'fallback')).toBe('fallback');
    expect(getSafeMembersErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM members' }, 'fallback')).toBe('fallback');
    expect(getAdminBackendMessage(new Error('raw-internal-crash'))).toBeNull();
    expect(getAdminBackendMessage({ statusCode: StatusCodes.NOT_FOUND, message: 'Member not found' })).toBe('Member not found');
  });

  it('detects HTTP 403 strictly from numeric status fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ response: { status: StatusCodes.FORBIDDEN } })).toBe(true);
    expect(isForbiddenStatusError({ message: '403 Forbidden' })).toBe(false);
  });

  it('matches tenantScope object strictly at queryKey[1] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_MEMBERS_QUERY_KEYS.scopedKey(scope, 'list');
    expect(isSameMembersTenantScope(key, scope)).toBe(true);
    expect(isSameMembersTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameMembersTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameMembersTenantScope(['admin_members', 'invalid'], scope)).toBe(false);
  });
});
