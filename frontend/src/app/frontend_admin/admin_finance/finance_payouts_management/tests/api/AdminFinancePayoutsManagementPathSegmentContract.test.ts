import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_payouts_management/config/admin_finance_payouts_management.url_config';
import {
  ADMIN_PAYOUTS_API,
  ADMIN_PAYOUTS_ROUTES,
} from '@/app/frontend_admin/admin_finance/finance_payouts_management/config/admin_finance_payouts_management.url_config';

describe('AdminFinancePayoutsManagement URL path segment and Rule 11 contract', () => {
  it('exports strictly ADMIN_PAYOUTS_ROUTES and ADMIN_PAYOUTS_API', () => {
    expect(ADMIN_PAYOUTS_ROUTES.root).toBe('/frontend_admin/admin_finance/finance_payouts_management');
    expect(ADMIN_PAYOUTS_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_PAYOUTS_ROUTES.gymBranchDirectory).toBe('/frontend_admin/admin_gyms/gyms_branches_directory');
    expect(Object.keys(urlConfig).sort()).toEqual(['ADMIN_PAYOUTS_API', 'ADMIN_PAYOUTS_ROUTES']);
  });

  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_PAYOUTS_API.detail('valid-1')).toBe('/api/v1/admin/payouts/valid-1');
  });

  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_PAYOUTS_API.detail('a/b?x#y')).toBe('/api/v1/admin/payouts/a%2Fb%3Fx%23y');
  });

  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_PAYOUTS_API.detail(id)).toThrow(TypeError);
  });
});
