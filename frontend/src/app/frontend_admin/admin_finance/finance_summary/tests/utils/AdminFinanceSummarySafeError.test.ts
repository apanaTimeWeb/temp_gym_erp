import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeFinanceSummaryErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_finance/finance_summary/utils/AdminFinanceSummarySafeError';
import {
  ADMIN_FINANCE_QUERY_KEYS,
  isSameFinanceSummaryTenantScope,
} from '@/app/frontend_admin/admin_finance/finance_summary/constants/AdminFinanceSummaryQueryKeys';

describe('finance summary safe error and tenant scope helpers', () => {
  const fallback = 'Generic retry message';

  it('passes safe plain-text 4xx messages through and masks 5xx/unsafe text', () => {
    expect(getSafeFinanceSummaryErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Invalid date range.' }, fallback)).toBe('Invalid date range.');
    expect(getSafeFinanceSummaryErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' }, fallback)).toBe(fallback);
    expect(getSafeFinanceSummaryErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM payments' }, fallback)).toBe(fallback);
    expect(getSafeFinanceSummaryErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, fallback)).toBe(fallback);
    expect(getSafeFinanceSummaryErrorMessage(new Error('403 forbidden text'), fallback)).toBe(fallback);
  });

  it('detects 403 only from numeric status or statusCode fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError(new Error('HTTP 403 Forbidden'))).toBe(false);
    expect(isForbiddenStatusError({ status: '403' })).toBe(false);
  });

  it('checks tenantScope strictly at queryKey[1..4] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_FINANCE_QUERY_KEYS.scopedKey(scope, 'summary', 'b1', 'this_month', '', '');
    expect(isSameFinanceSummaryTenantScope(key, scope)).toBe(true);
    expect(isSameFinanceSummaryTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameFinanceSummaryTenantScope(key, { ...scope, branchId: '11111111-1111-4111-8111-111111111102' })).toBe(false);
    expect(isSameFinanceSummaryTenantScope(key, { ...scope, role: 'manager' })).toBe(false);
    expect(isSameFinanceSummaryTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameFinanceSummaryTenantScope(undefined, scope)).toBe(false);
  });
});
