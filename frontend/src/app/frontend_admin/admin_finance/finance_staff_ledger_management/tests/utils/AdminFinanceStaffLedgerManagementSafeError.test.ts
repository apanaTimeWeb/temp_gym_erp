import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeStaffLedgerErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/utils/AdminFinanceStaffLedgerManagementSafeError';
import {
  ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS,
  isSameStaffLedgerTenantScope,
} from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/constants/AdminFinanceStaffLedgerManagementQueryKeys';
import { displayValue } from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/utils/AdminFinanceStaffLedgerManagementDisplayValue';

describe('staff ledger safe error, displayValue, and tenant scope helpers', () => {
  const fallback = 'Generic retry message';

  it('passes safe plain-text 4xx messages through and masks 5xx/unsafe text', () => {
    expect(getSafeStaffLedgerErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Ledger record not found.' }, fallback)).toBe('Ledger record not found.');
    expect(getSafeStaffLedgerErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' }, fallback)).toBe(fallback);
    expect(getSafeStaffLedgerErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM ledger' }, fallback)).toBe(fallback);
    expect(getSafeStaffLedgerErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, fallback)).toBe(fallback);
    expect(getSafeStaffLedgerErrorMessage(new Error('403 forbidden text'), fallback)).toBe(fallback);
  });

  it('detects 403 only from numeric status or statusCode fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError(new Error('HTTP 403 Forbidden'))).toBe(false);
    expect(isForbiddenStatusError({ status: '403' })).toBe(false);
  });

  it('checks tenantScope strictly at queryKey[1..4] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.scopedKey(scope, 'ledger', 's1');
    expect(isSameStaffLedgerTenantScope(key, scope)).toBe(true);
    expect(isSameStaffLedgerTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameStaffLedgerTenantScope(key, { ...scope, branchId: '11111111-1111-4111-8111-111111111102' })).toBe(false);
    expect(isSameStaffLedgerTenantScope(key, { ...scope, role: 'manager' })).toBe(false);
    expect(isSameStaffLedgerTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameStaffLedgerTenantScope(undefined, scope)).toBe(false);
  });

  it('preserves 0 and false in displayValue while falling back on empty/whitespace/NaN', () => {
    expect(displayValue(0)).toBe('0');
    expect(displayValue(false)).toBe('false');
    expect(displayValue('   ')).toBe('—');
    expect(displayValue(Number.NaN)).toBe('—');
    expect(displayValue(null)).toBe('—');
  });
});
