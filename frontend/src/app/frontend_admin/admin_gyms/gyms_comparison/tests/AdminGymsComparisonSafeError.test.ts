import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeGymsComparisonErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonSafeError';
import {
  ADMIN_GYMS_COMPARISON_QUERY_KEYS,
  isSameGymsComparisonTenantScope,
} from '@/app/frontend_admin/admin_gyms/gyms_comparison/constants/AdminGymsComparisonQueryKeys';

describe('gyms comparison safe error and tenant scope helpers', () => {
  const fallback = 'Generic retry message';

  it('passes safe plain-text 4xx messages through and masks 5xx/unsafe text', () => {
    expect(getSafeGymsComparisonErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Comparison unavailable.' }, fallback)).toBe('Comparison unavailable.');
    expect(getSafeGymsComparisonErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' }, fallback)).toBe(fallback);
    expect(getSafeGymsComparisonErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM gyms' }, fallback)).toBe(fallback);
    expect(getSafeGymsComparisonErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, fallback)).toBe(fallback);
    expect(getSafeGymsComparisonErrorMessage(new Error('403 forbidden text'), fallback)).toBe(fallback);
  });

  it('detects 403 only from numeric status or statusCode fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError(new Error('HTTP 403 Forbidden'))).toBe(false);
    expect(isForbiddenStatusError({ status: '403' })).toBe(false);
  });

  it('checks tenantScope strictly at queryKey[1..4] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: 'all', role: 'admin', userId: 'u1' };
    const key = ADMIN_GYMS_COMPARISON_QUERY_KEYS.scopedKey(scope, 'list');
    expect(isSameGymsComparisonTenantScope(key, scope)).toBe(true);
    expect(isSameGymsComparisonTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameGymsComparisonTenantScope(key, { ...scope, branchId: '11111111-1111-4111-8111-111111111102' })).toBe(false);
    expect(isSameGymsComparisonTenantScope(key, { ...scope, role: 'manager' })).toBe(false);
    expect(isSameGymsComparisonTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameGymsComparisonTenantScope(undefined, scope)).toBe(false);
  });
});
