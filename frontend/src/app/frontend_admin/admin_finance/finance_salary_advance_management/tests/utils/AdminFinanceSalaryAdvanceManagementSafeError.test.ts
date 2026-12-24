import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeSalaryAdvanceErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/utils/AdminFinanceSalaryAdvanceManagementSafeError';
import {
  ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS,
  isSameSalaryAdvanceTenantScope,
} from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/constants/AdminFinanceSalaryAdvanceManagementQueryKeys';

describe('salary advance safe error and tenant scope helpers', () => {
  const fallback = 'Generic retry message';

  it('passes safe plain-text 4xx messages through', () => {
    expect(getSafeSalaryAdvanceErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Advance limit exceeded.' }, fallback)).toBe('Advance limit exceeded.');
  });

  it('masks 5xx errors and unsafe SQL/HTML/script/stack text', () => {
    expect(getSafeSalaryAdvanceErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' }, fallback)).toBe(fallback);
    expect(getSafeSalaryAdvanceErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM users' }, fallback)).toBe(fallback);
    expect(getSafeSalaryAdvanceErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, fallback)).toBe(fallback);
    expect(getSafeSalaryAdvanceErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'javascript:void(0)' }, fallback)).toBe(fallback);
    expect(getSafeSalaryAdvanceErrorMessage(new Error('403 forbidden text'), fallback)).toBe(fallback);
  });

  it('detects 403 only from numeric status or statusCode fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError(new Error('HTTP 403 Forbidden'))).toBe(false);
    expect(isForbiddenStatusError({ status: '403' })).toBe(false);
  });

  it('checks tenantScope strictly at queryKey[1]', () => {
    const key = ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.scopedKey({ tenantId: '99999999-9999-4999-8999-999999999901', userId: 'u1' }, 'staff', {});
    expect(isSameSalaryAdvanceTenantScope(key, { tenantId: '99999999-9999-4999-8999-999999999901', userId: 'u1' })).toBe(true);
    expect(isSameSalaryAdvanceTenantScope(key, { tenantId: 't2', userId: 'u1' })).toBe(false);
    expect(isSameSalaryAdvanceTenantScope(key, { tenantId: '99999999-9999-4999-8999-999999999901', userId: 'u2' })).toBe(false);
    expect(isSameSalaryAdvanceTenantScope(undefined, { tenantId: '99999999-9999-4999-8999-999999999901', userId: 'u1' })).toBe(false);
  });
});
