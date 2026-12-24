import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_payroll_management/config/admin_finance_payroll_management.url_config';
import {
  ADMIN_FINANCE_PAYROLL_API,
  ADMIN_FINANCE_PAYROLL_ROUTES,
} from '@/app/frontend_admin/admin_finance/finance_payroll_management/config/admin_finance_payroll_management.url_config';

describe('finance_payroll_management route and API contract', () => {
  it('declares its canonical internal route and exports strictly ROUTES and API', () => {
    expect(ADMIN_FINANCE_PAYROLL_ROUTES.root).toBe('/frontend_admin/admin_finance/finance_payroll_management');
    expect(Object.keys(urlConfig).sort()).toEqual(['ADMIN_FINANCE_PAYROLL_API', 'ADMIN_FINANCE_PAYROLL_ROUTES']);
  });

  it('preserves source-backed HR payroll endpoints', () => {
    expect(ADMIN_FINANCE_PAYROLL_API.staffBase).toBe('/api/v1/admin/hr/staff');
    expect(ADMIN_FINANCE_PAYROLL_API.staffUpdate('staff-1')).toBe('/api/v1/admin/hr/staff/staff-1');
    expect(ADMIN_FINANCE_PAYROLL_API.payrollsBase).toBe('/api/v1/admin/hr/payrolls');
    expect(ADMIN_FINANCE_PAYROLL_API.payrollUpdate('payroll-1')).toBe('/api/v1/admin/hr/payrolls/payroll-1');
    expect(ADMIN_FINANCE_PAYROLL_API.summary).toBe('/api/v1/admin/hr/summary');
  });

  it('encodes staff and payroll IDs as a single API path segment', () => {
    expect(ADMIN_FINANCE_PAYROLL_API.staffUpdate('s/1?x#y')).toBe('/api/v1/admin/hr/staff/s%2F1%3Fx%23y');
    expect(ADMIN_FINANCE_PAYROLL_API.payrollUpdate('p/1?x#y')).toBe('/api/v1/admin/hr/payrolls/p%2F1%3Fx%23y');
    expect(ADMIN_FINANCE_PAYROLL_API.staffUpdate('50%')).toBe('/api/v1/admin/hr/staff/50%25');
  });

  it('rejects reserved dot-only ID path segments before browser normalization', () => {
    expect(() => ADMIN_FINANCE_PAYROLL_API.payrollUpdate('.')).toThrow('Invalid path identifier');
    expect(() => ADMIN_FINANCE_PAYROLL_API.payrollUpdate('..')).toThrow('Invalid path identifier');
  });
});
