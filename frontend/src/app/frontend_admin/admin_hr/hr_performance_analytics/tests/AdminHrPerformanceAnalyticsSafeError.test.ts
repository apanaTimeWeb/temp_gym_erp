// RESPONSIBILITY: Verifies safe error masking, numeric 403 detection, and tenant query scope guard.
// DATA FLOW: test cases → SafeError / QueryKeys → assertions.

import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeHrPerformanceErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_hr/hr_performance_analytics/utils/AdminHrPerformanceAnalyticsSafeError';
import {
  ADMIN_HR_PERFORMANCE_QUERY_KEYS,
  isSameHrPerformanceTenantScope,
} from '@/app/frontend_admin/admin_hr/hr_performance_analytics/constants/AdminHrPerformanceAnalyticsQueryKeys';

describe('hr_performance_analytics safe error and tenant scope helpers', () => {
  it('passes plain-text 4xx messages through and masks 5xx/SQL/HTML/stack text', () => {
    expect(getSafeHrPerformanceErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Invalid period selected.' }, 'fallback')).toBe('Invalid period selected.');
    expect(getSafeHrPerformanceErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'DB failure' }, 'fallback')).toBe('fallback');
    expect(getSafeHrPerformanceErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<img src=x onerror=alert(1)>' }, 'fallback')).toBe('fallback');
    expect(getSafeHrPerformanceErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM staff' }, 'fallback')).toBe('fallback');
  });

  it('detects HTTP 403 strictly from numeric status fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ response: { status: StatusCodes.FORBIDDEN } })).toBe(true);
    expect(isForbiddenStatusError({ message: '403 Forbidden' })).toBe(false);
  });

  it('checks tenantScope strictly at queryKey[1..4] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_HR_PERFORMANCE_QUERY_KEYS.scopedKey(scope, 'performance');
    expect(isSameHrPerformanceTenantScope(key, scope)).toBe(true);
    expect(isSameHrPerformanceTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameHrPerformanceTenantScope(key, { ...scope, branchId: '11111111-1111-4111-8111-111111111102' })).toBe(false);
    expect(isSameHrPerformanceTenantScope(['admin_hr_performance', 't1'], scope)).toBe(false);
  });
});
