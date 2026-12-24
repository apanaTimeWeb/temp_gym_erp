import { describe, expect, it } from 'vitest';
import { ADMIN_COUPONS_API } from '@/app/frontend_admin/admin_billing/billing_coupons_management/config/admin_billing_coupons_management.url_config';

describe('AdminBillingCouponsManagement URL path segment boundary', () => {
  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_COUPONS_API.detail('valid-1')).toBe('/api/v1/admin/coupons/valid-1');
  });
  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_COUPONS_API.detail('a/b?x#y')).toBe('/api/v1/admin/coupons/a%2Fb%3Fx%23y');
  });
  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_COUPONS_API.detail(id)).toThrow(TypeError);
  });
});
