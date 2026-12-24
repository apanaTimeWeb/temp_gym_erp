import { describe, expect, it } from 'vitest';
import { ADMIN_PLANS_API } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/config/admin_billing_plans_catalog.url_config';

describe('AdminBillingPlansCatalog URL path segment boundary', () => {
  it('preserves the existing endpoint for an ordinary identifier', () => {
    expect(ADMIN_PLANS_API.getOne('valid-1')).toBe('/api/v1/admin/plans/valid-1');
  });
  it('encodes separators, query and fragment delimiters in identifiers', () => {
    expect(ADMIN_PLANS_API.getOne('a/b?x#y')).toBe('/api/v1/admin/plans/a%2Fb%3Fx%23y');
  });
  it.each(['', ' ', '.', '..'])('rejects empty or reserved identifier %s', (id) => {
    expect(() => ADMIN_PLANS_API.getOne(id)).toThrow(TypeError);
  });
});
